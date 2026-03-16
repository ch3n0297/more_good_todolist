# ARCHITECT

## 1. 文件定位

本文件是下一階段重構的主要落地藍圖，用來把 [`DESIGN.md`](../DESIGN.md) 中偏概念性的方向，收斂成後續可直接分階段實作的方案。

本版設計以目前已存在的程式結構為起點，特別對齊下列既有現況：

- [`backend/src/lib/task-service.ts`](../backend/src/lib/task-service.ts) 已完成任務生命週期與時間分類，但尚未承接到期規則、通知與背景工作。
- [`backend/src/repository/sqlite.ts`](../backend/src/repository/sqlite.ts) 目前僅落地 `tasks` 持久化，尚未擴充通知與工作紀錄資料表。
- [`shared/src/schemas.ts`](../shared/src/schemas.ts) 目前僅有任務建立與查詢 schema，shared 契約不足以支撐新階段 API 邊界。
- [`frontend/src/App.tsx`](../frontend/src/App.tsx) 集中了承載建立任務、分類設定、列表渲染與操作流程，前端責任尚未拆開。

本文件的目的不是重寫既有設計，而是定義一份可以交給後續實作者逐階段照表執行的重構方案。

---

## 2. 重構目標

1. **把概念性藍圖轉成可分階段落地的架構方案**
   - 讓 shared、domain、repository、api、worker、frontend 的邊界可直接對應到實作目錄與責任分工。

2. **在不破壞既有任務生命週期的前提下，擴充下一階段能力**
   - 任務 `dueAt`
   - 即將到期與逾期判定
   - 站內通知中心
   - 背景工作與固定掃描
   - 失敗重試與監控檢視

3. **把目前未定稿的跨層契約補齊**
   - shared 型別與 schema
   - SQLite schema
   - API request/response 邊界
   - worker 與 monitor 所需資料模型

4. **降低單一檔案與單一模組責任過度集中**
   - 後端不再只靠單一 task service 撐起所有規則。
   - 前端不再由 [`frontend/src/App.tsx`](../frontend/src/App.tsx) 承載全部畫面與流程責任。

5. **讓文件可直接支援後續 code mode 分階段執行**
   - 每一階段都要有輸出物、依賴順序、風險與驗收條件。

---

## 3. 非目標

本次重構設計**不**包含以下範圍：

- 不新增登入、使用者、角色與權限控管。
- 不導入 Email、簡訊、Webhook 等外部通知通道，僅處理站內通知。
- 不導入分散式 queue 或外部 job system，第一版先以同 repo 的獨立 worker process 落地。
- 不重寫現有技術棧，仍維持 React + Vite、Next.js、SQLite、TypeScript。
- 不在本階段處理通知批次清除、監控趨勢報表、複雜分析儀表板。
- 不修改 [`DESIGN.md`](../DESIGN.md) 與其他文件，本次僅提升本文件為主藍圖。

---

## 4. 目前系統 vs 目標系統差距摘要

| 面向 | 目前系統 | 目標系統 | 本次重構要補的缺口 |
| --- | --- | --- | --- |
| 任務模型 | 已有 title、description、priority、status、時間欄位 | 任務需額外支援 `dueAt` 與到期規則 | shared 契約、domain 規則、DB schema 都要同步擴充 |
| shared 契約 | 僅覆蓋建立任務與查詢任務 | 需覆蓋 task、notification、monitor、job run DTO 與 schema | 把 API 邊界從各層隱含行為改成明確契約 |
| domain | 以任務生命週期與分類為主 | 增加 due rule、notification orchestration、job run/retry 規則 | 拆分服務責任與輸入輸出模型 |
| repository | 目前只有 `tasks` 實作 | 需支援 tasks、notifications、job_runs、job_retry_events | 把資料存取由單一 repository 演進成多個資料存取介面 |
| API | 已有 task routes 與 health baseline | 需補 notifications、monitor、擴充 task API | 補齊 request/response、錯誤碼與邊界規格 |
| worker / scheduler | 尚未落地 | 需固定掃描、寫入通知、記錄 job run、失敗重試 | 定義執行入口、排程方式、手動觸發與失敗處理 |
| frontend | [`frontend/src/App.tsx`](../frontend/src/App.tsx) 集中任務功能 | 需拆成 task、notification、monitor 三個主要畫面責任 | UI 元件、資料抓取與狀態管理需拆層 |
| 文件與測試 | 既有文件主要描述核心任務流程 | 需能驗證擴充功能與分階段 rollout | 文件要成為實作指令，不只是概念說明 |

**結論**：現況不是缺單一功能，而是缺少可以支撐下一階段能力的模組邊界與跨層契約。因此本次重構應優先處理 shared、資料表、domain 介面與 API 邊界，再讓 worker 與 frontend 按相同契約接上。

---

## 5. 目標系統高層架構

```mermaid
flowchart LR
  FE[Frontend] --> API[API Adapters]
  FE --> SH[Shared Contracts]
  API --> SH
  API --> DOM[Backend Domain]
  DOM --> SH
  DOM --> PORT[Repository Ports]
  PORT --> REPO[SQLite Repositories]
  REPO --> DB[(SQLite)]
  SCH[Scheduler] --> WRK[Workers]
  WRK --> DOM
  WRK --> PORT
  WRK --> SH
```

### 5.1 依賴方向

依賴方向必須固定為：

`shared <- domain <- api`

`shared <- domain <- worker`

`domain <- repository port <- sqlite repository`

### 5.2 邊界原則

1. **`shared` 是最低層契約**
   - 只放型別、schema、DTO、列舉值、查詢模型。
   - 不放 React、Next.js、SQLite、背景排程細節。

2. **`backend domain` 是規則核心**
   - 負責任務狀態流、到期判定、通知建立決策、job run/retry 規則。
   - 不直接依賴 Next.js route 或 SQLite driver。

3. **`repository` 是資料存取實作層**
   - 只負責 persistence，不承擔業務規則。
   - 對 domain 提供介面實作，不把 SQL 細節洩漏到 API 與 worker。

4. **`api` 與 `worker-scheduler` 都是 adapter**
   - API 負責 HTTP 輸入輸出。
   - Worker 負責排程觸發、執行流程與失敗紀錄。
   - 兩者都透過 domain service 驅動業務規則。

5. **`frontend` 只依賴 shared 契約與 API client**
   - 不在 UI 內自行推導通知持久化或重試結果。
   - 所有提醒與監控資訊都以後端結果為準。

---

## 6. 模組切分與責任定義

### 6.1 shared

**建議承載位置**

- `shared/src/types.ts`
- `shared/src/schemas.ts`
- `shared/src/index.ts`
- 後續可按功能拆成 `task`、`notification`、`monitor`、`job` 子檔

**責任**

- 定義 task、notification、job run、job retry event 的公開 DTO。
- 定義 create task、list task、list notifications、mark notification read、monitor summary 的 schema。
- 定義列舉值，如 `priority`、`taskStatus`、`notificationKind`、`jobRunStatus`。
- 定義 API request/response 型別與 query model。

**允許依賴**

- `zod`
- 純 TypeScript 型別工具

**禁止依賴**

- React
- Next.js
- SQLite driver
- Domain service 實作

**邊界要求**

- `shared` 的欄位命名要直接成為 API 邊界語言。
- 不可在 backend 與 frontend 各自維護一份相近但不一致的型別。

### 6.2 backend domain

**建議承載位置**

- `backend/src/domain/task-model.ts`
- `backend/src/domain/errors.ts`
- 新增 task、notification、job、due rule 相關 service 與 model 檔案

**責任**

- 任務生命週期規則維持由 task domain 管理。
- 新增 `dueAt` 驗證與即將到期、逾期判定規則。
- 定義通知建立條件、去重條件與訊息組裝規則。
- 定義 job run 狀態遷移、重試上限與錯誤摘要規則。
- 對外提供 API 與 worker 共用的 use case 入口。

**允許依賴**

- `shared`
- Domain 介面與 port
- clock abstraction

**禁止依賴**

- Next.js route handler
- better-sqlite3
- React UI state

**邊界要求**

- Domain service 回傳明確結果物件或 domain entity，不回傳 framework response。
- 非法狀態轉移與規則衝突仍維持以 domain error 表達。

### 6.3 repository

**建議承載位置**

- `backend/src/repository/`
- 建議由單一 [`backend/src/repository/sqlite.ts`](../backend/src/repository/sqlite.ts) 演進為多個 repository 檔案，至少區分 task、notification、job run

**責任**

- SQLite migration 與查詢語句管理。
- 提供 `TaskRepository`、`NotificationRepository`、`JobRunRepository`、`JobRetryEventRepository` 的實作。
- 提供 task due scan 所需查詢，例如依 `status` 與 `dueAt` 查候選任務。
- 負責 unique constraint 與 dedupe key 寫入。

**允許依賴**

- Domain repository port
- SQLite driver
- Node file system

**禁止依賴**

- HTTP request parsing
- React component
- 業務規則判定

**邊界要求**

- Repository 層不決定任務是否該通知，只執行 domain 已決定的寫入行為。
- Migration 採 additive 策略，不做破壞式 drop/rename。

### 6.4 api

**建議承載位置**

- `backend/src/app/api/tasks/**`
- `backend/src/app/api/notifications/**`
- `backend/src/app/api/monitor/**`
- `backend/src/app/api/health/**`

**責任**

- 驗證 request body 與 query string。
- 呼叫 domain use case。
- 將 domain error 轉成一致的 HTTP response。
- 暴露 task、notification、monitor、health API。

**允許依賴**

- `shared`
- domain service
- API 專用 mapping 與 response helper

**禁止依賴**

- 直接寫 SQL
- 自行實作到期或重試規則

**邊界要求**

- API handler 保持薄層，不把規則落在 route handler 內。
- task 與 notification 的輸入格式以 shared schema 為單一來源。

### 6.5 worker-scheduler

**建議承載位置**

- `backend/src/worker/`
- `backend/src/scheduler/`
- 或集中在 `backend/src/jobs/`

**第一版落地決策**

- 採 **同 repo、獨立 worker process**。
- 不把固定排程直接綁進 Next.js request lifecycle。
- Scheduler 負責定時觸發，worker 負責一次掃描的完整執行。

**責任**

- 每 5 分鐘觸發 due scan 與 overdue scan。
- 寫入 `job_runs` 與 `job_retry_events`。
- 依 domain 規則建立通知與 dedupe key。
- 在失敗時安排固定間隔重試，最多 3 次。
- 提供手動觸發入口，方便測試與本機驗證。

**允許依賴**

- domain service
- repository port
- clock abstraction
- process / timer 控制

**禁止依賴**

- React
- browser API
- UI 層狀態

**邊界要求**

- Scheduler 不包含業務判定，只決定何時執行。
- Worker 每次執行都必須產生可追蹤的 job run 記錄。

### 6.6 frontend

**建議承載位置**

- `frontend/src/App.tsx` 保留為頁面組裝殼層
- `frontend/src/components/`
- `frontend/src/lib/api.ts`
- 後續建議增加 `frontend/src/features/tasks`、`frontend/src/features/notifications`、`frontend/src/features/monitor`

**責任**

- Task Composer：建立任務與輸入 `dueAt`。
- Task List / Group Panel：顯示建立時間與完成時間分類。
- Reminder Center：顯示 unread / all notifications。
- Monitor View：顯示背景工作摘要與最近失敗資訊。
- API client：封裝 task、notification、monitor API。

**允許依賴**

- `shared`
- frontend API client
- 純 UI utility

**禁止依賴**

- 直接推導通知持久化規則
- 直接操作 SQLite
- 重試排程與監控統計邏輯

**邊界要求**

- [`frontend/src/App.tsx`](../frontend/src/App.tsx) 不再承載所有邏輯，應退回為組裝層。
- 前端只消費 API 結果，不自行推導 dueSoon 或 overdue 持久化結果。

---

## 7. 目標資料模型與資料庫擴充

### 7.1 Task

在既有 task 模型上新增：

- `dueAt: datetime | null`

**說明**

- `dueAt = null` 代表不參與到期掃描。
- 現有生命週期欄位保留不變。
- 舊資料 migration 後一律回填 `null`。

### 7.2 Notification

新增 `notifications`：

- `id: string`
- `taskId: string`
- `kind: due_soon | overdue | job_failed`
- `message: string`
- `dedupeKey: string`
- `createdAt: datetime`
- `readAt: datetime | null`

**建議索引與約束**

- `UNIQUE(dedupe_key)`
- index on `task_id`
- index on `read_at`
- index on `kind`

### 7.3 JobRun

新增 `job_runs`：

- `id: string`
- `jobName: due_scan | overdue_scan | retry_runner`
- `status: success | failed | partial`
- `scheduledAt: datetime`
- `startedAt: datetime`
- `finishedAt: datetime | null`
- `attemptCount: number`
- `errorMessage: string | null`

**建議索引**

- index on `job_name, scheduled_at`
- index on `status`
- index on `started_at desc`

### 7.4 JobRetryEvent

新增 `job_retry_events`：

- `id: string`
- `jobRunId: string`
- `attempt: number`
- `status: scheduled | running | failed | success`
- `errorMessage: string | null`
- `createdAt: datetime`

**建議索引**

- index on `job_run_id, attempt`
- index on `created_at desc`

### 7.5 Migration 原則

1. 先做 additive migration，再導入新功能。
2. `tasks` 表只新增 `due_at`，不改動既有欄位語意。
3. `notifications`、`job_runs`、`job_retry_events` 全部採新表建立。
4. migration 必須可重複執行，不依賴手動資料清理。
5. rollback 時不回刪資料表，只停用新功能入口。

---

## 8. 核心 API 邊界

### 8.1 Task API

| 端點 | 目的 | 請求重點 | 回應重點 |
| --- | --- | --- | --- |
| `POST /api/tasks` | 建立任務 | `title`、`description`、`priority`、`dueAt?` | 完整 task DTO |
| `GET /api/tasks` | 查詢與分組任務 | `classifyBy`、`groupUnit`、`order` | `GroupedTasks`，每個 task 含 `dueAt` |
| `POST /api/tasks/{id}/start` | 開始任務 | path `id` | 更新後 task |
| `POST /api/tasks/{id}/pause` | 暫停任務 | path `id` | 更新後 task |
| `POST /api/tasks/{id}/resume` | 續作任務 | path `id` | 更新後 task |
| `POST /api/tasks/{id}/complete` | 完成任務 | path `id` | 更新後 task |
| `POST /api/tasks/{id}/reopen` | 重開任務 | path `id` | 更新後 task |

**邊界決策**

- `dueAt` 為可選欄位，舊 client 不送也能相容。
- 任務分類仍以 `createdAt` 與 `completedAt` 為主，不新增 `dueAt` 分類模式，避免同階段膨脹。

### 8.2 Notification API

| 端點 | 目的 | 請求重點 | 回應重點 |
| --- | --- | --- | --- |
| `GET /api/notifications` | 取得通知列表 | `status=unread|all`、可選 `kind`、`limit` | `items`、`unreadCount` |
| `POST /api/notifications/{id}/read` | 單筆通知標記已讀 | path `id` | 更新後 notification |

**邊界決策**

- 批次已讀先列為非目標，不納入第一版 API。
- `job_failed` 通知僅由 worker / retry 邏輯建立，不由前端主動產生。

### 8.3 Monitor API

| 端點 | 目的 | 回應重點 |
| --- | --- | --- |
| `GET /api/monitor/summary` | 提供監控頁摘要 | `lastRunAt`、`successCount`、`failureCount`、`latestErrorMessage` |
| `GET /api/monitor/job-runs` | 提供最近 job run 與 retry 詳情 | 最近執行紀錄、狀態、attemptCount、errorMessage |

**邊界決策**

- 第一版監控頁只做最新狀態與近期失敗資訊，不做趨勢圖。

### 8.4 Health API

| 端點 | 目的 | 回應重點 |
| --- | --- | --- |
| `GET /api/health` | 檢查系統健康狀態 | API、DB、Scheduler 狀態摘要 |

**邊界決策**

- health 不回傳完整 job log，只提供運作摘要。
- 詳細執行紀錄由 monitor API 提供。

---

## 9. 核心資料流

### 9.1 任務建立與查詢流程

1. Frontend 送出 task form，包含可選 `dueAt`。
2. API 以 shared schema 驗證輸入。
3. Task domain 建立 task，正規化 `dueAt` 與時間欄位。
4. Task repository 寫入 SQLite。
5. Frontend 重新查詢 grouped tasks，畫面統一由後端結果刷新。

### 9.2 到期掃描與通知建立流程

```mermaid
sequenceDiagram
  participant SCH as Scheduler
  participant WRK as Due Worker
  participant DOM as Due Rule Service
  participant REPO as Repository
  participant DB as SQLite

  SCH->>WRK: tick every 5 minutes
  WRK->>REPO: load due candidates
  REPO->>DB: select tasks by dueAt and status
  WRK->>DOM: classify dueSoon or overdue
  DOM-->>WRK: notification decisions
  WRK->>REPO: persist notifications and job run
  REPO->>DB: insert notifications and update job_runs
```

**執行重點**

- Worker 只掃描 `dueAt != null` 且 `status != completed` 的任務。
- `due_soon` 判定為距離 `dueAt` 小於等於 24 小時。
- `overdue` 判定為超過 `dueAt` 且尚未完成。
- 通知建立前要先檢查 dedupe key，避免重複灌入。

### 9.3 失敗重試流程

1. Worker 執行任一 job 時若失敗，先建立 `job_runs` 失敗紀錄。
2. 寫入第一筆 `job_retry_events`，狀態為 `scheduled`。
3. Retry runner 於固定 5 分鐘後重新執行。
4. 每次重試都增加 `attemptCount` 並補一筆 retry event。
5. 最多重試 3 次，若仍失敗則保留 `job_runs.status = failed`。
6. 若重試成功，更新該次 job run 最終狀態並保留歷次 retry event。

### 9.4 前端通知與監控流程

1. Reminder Center 透過 notification API 取得 unread 與全部通知。
2. 使用者標記已讀時，只呼叫 notification API，不在前端直接修改資料來源真相。
3. Monitor View 透過 monitor API 取得 summary 與最近 job runs。
4. Frontend 僅做畫面狀態切換與格式化顯示，不推導 job 是否成功。

---

## 10. 分階段落地計畫

### Phase 1: shared + db

**目標**：先補齊跨層契約與持久化基礎，避免後續 API 與 worker 各自長出不同模型。

**工作內容**

- 擴充 shared task DTO，加入 `dueAt`。
- 新增 notification、monitor、job run、job retry event 的型別與 schema。
- 規劃並落地 SQLite migration：
  - `tasks.due_at`
  - `notifications`
  - `job_runs`
  - `job_retry_events`
- 補齊 repository port 介面。

**完成條件**

- 新舊 task 資料都能正常 round-trip。
- migration 可重複執行。
- 舊有 task 相關測試不因 schema 擴充而失效。

### Phase 2: backend domain + api

**目標**：把 shared 與 DB 能力接成可用的後端規則與 API 邊界。

**工作內容**

- 擴充 task service 讓 `createTask` 與 task DTO 支援 `dueAt`。
- 抽出 due rule service 與 notification orchestration service。
- 新增 notification read/list use case。
- 新增 monitor summary 與 job run list use case。
- 補 task、notification、monitor API routes。
- 統一 domain error 到 HTTP error mapping。

**完成條件**

- task API 可接受與回傳 `dueAt`。
- notification API 與 monitor API 可被前端呼叫。
- API 契約與 shared schema 完全對齊。

### Phase 3: worker + scheduler

**目標**：落地背景工作與失敗重試，讓通知不依賴前端推導。

**工作內容**

- 建立獨立 worker entrypoint。
- 建立 scheduler runner 與手動 trigger。
- 實作 due scan、overdue scan、retry runner。
- 實作 notification dedupe。
- 實作 job run 與 retry event 寫入。
- 擴充 health 資訊以反映 scheduler 狀態。

**完成條件**

- 固定頻率掃描可寫入通知與 job log。
- 失敗時可留下 retry event，成功時可正確更新最終狀態。
- scheduler 可被停用，不影響核心 task API。

### Phase 4: frontend

**目標**：把 UI 從單一檔案集中式實作，重構為多模組畫面。

**工作內容**

- 任務建立表單加入 `dueAt` 輸入與驗證。
- 任務列表顯示 due 狀態與到期相關欄位。
- 新增 Reminder Center。
- 新增 Monitor View。
- 重構 [`frontend/src/App.tsx`](../frontend/src/App.tsx) 成組裝層，將 task、notification、monitor 分離。
- 擴充 API client，統一 task、notification、monitor 呼叫。

**完成條件**

- `App.tsx` 不再承載所有 UI 細節與流程邏輯。
- 前端可以完整顯示 `dueAt`、通知中心與監控摘要。
- UI 與 API 契約一致，不出現前端自推導通知狀態。

### Phase 5: testing + doc rollout

**目標**：完成回歸驗證與分階段啟用順序，避免新功能拖垮既有流程。

**工作內容**

- Unit test：到期判定、通知 dedupe、job retry 狀態流。
- Integration test：task API、notification API、monitor API、SQLite migration、worker 寫入紀錄。
- E2E：建立帶 `dueAt` 的任務、驗證通知顯示、驗證監控頁摘要。
- 文件 rollout：以本文件作為主藍圖，後續若要同步其他文件，應以本文件定稿內容為基準。
- 佈署 rollout 順序：先 DB，再 backend API，再 worker 關閉狀態驗證，再 frontend，最後啟用 scheduler。

**完成條件**

- 新舊任務流程皆通過。
- worker 開啟與關閉皆可驗證。
- 文件、測試與程式行為一致。

---

## 11. 風險與回滾策略

### 11.1 主要風險

| 風險 | 說明 | 緩解方式 |
| --- | --- | --- |
| 模組邊界再次混回單體 | API、domain、repository 若未拆清，後續 worker 與 monitor 會再度耦合 | 先以 shared 契約與 repository port 固定邊界，再做功能擴充 |
| migration 破壞既有資料 | `tasks` 表若直接重構欄位，可能影響現有任務資料 | 僅做 additive migration，既有資料 `dueAt = null` |
| 重複通知灌入 | 排程重複掃描時容易重複建立 `due_soon` 或 `overdue` | `dedupeKey` + unique constraint + domain 判定雙層保護 |
| worker 與 web 生命週期互相干擾 | 若把排程綁進 Next.js process，容易造成不穩定 | 第一版採獨立 worker process |
| 前端重構造成既有流程回歸 | [`frontend/src/App.tsx`](../frontend/src/App.tsx) 拆分時，任務清單與操作容易壞掉 | 先抽 API client 與子元件，再逐步搬移畫面責任 |
| 文件與實作不同步 | 若 API 邊界未固定，shared 與 UI 會各自演化 | 以本文件定義 phase 與驗收條件，實作前先對照本文件 |

### 11.2 回滾原則

1. **先停 scheduler，再談功能回退**
   - 若背景工作不穩，先關閉 scheduler，不回滾既有 task API。

2. **保留 additive schema，不做破壞式 rollback migration**
   - 新表與新欄位可以保留，功能入口可暫時關閉。

3. **前端功能可獨立隱藏**
   - 若 notification 或 monitor API 尚未穩定，先隱藏 Reminder Center 與 Monitor View，不影響任務主流程。

4. **API 相容性優先**
   - `dueAt` 保持 optional，舊 client 不需同步更新即可繼續使用。

### 11.3 遷移順序

建議實際 rollout 依下列順序執行：

1. 先部署 DB migration。
2. 再部署 backend API 與 repository 擴充。
3. 啟動 worker，但先以手動 trigger 驗證。
4. 前端接上新 API。
5. 最後啟用固定排程。

---

## 12. 驗收條件

以下條件全部成立，才視為本次重構設計已被正確落地：

### 12.1 shared 與 schema

- `shared` 已可表達 task、notification、monitor、job run 契約。
- 建立任務與查詢任務已支援 `dueAt`。
- notification 與 monitor API 的 request/response 有明確 schema。

### 12.2 backend 與資料庫

- `tasks` 已新增 `dueAt` 且不影響舊資料。
- `notifications`、`job_runs`、`job_retry_events` 已落地並可查詢。
- domain 規則與 repository 實作邊界清楚，不把業務規則塞進 route 或 SQL 實作。

### 12.3 worker 與 scheduler

- due scan、overdue scan、retry runner 可獨立驗證。
- 每次 job 執行都能留下可追蹤紀錄。
- 重試上限、固定間隔、最終失敗行為都可驗證。
- 通知 dedupe 生效，不會因重複掃描產生重複通知。

### 12.4 frontend

- 任務建立 UI 可輸入 `dueAt`。
- 通知中心可顯示 unread 與已讀狀態變更。
- 監控頁可顯示最後執行時間、成功次數、失敗次數、最近錯誤。
- [`frontend/src/App.tsx`](../frontend/src/App.tsx) 已降為組裝層，而非全部責任集中點。

### 12.5 測試與文件

- Unit、integration、E2E 覆蓋下一階段新增能力。
- 舊有任務生命週期與時間分類流程仍維持通過。
- 後續實作與驗收可直接依本文件 phase 順序推進。

---

## 13. 實作指引摘要

若後續切入 code mode，建議直接依下列順序執行：

1. 先做 shared 契約與 DB migration。
2. 再做 backend domain 與 API 邊界。
3. 再做 worker、scheduler、retry 與 monitor summary。
4. 最後做 frontend 拆分與 UI 接線。
5. 每個 phase 結束都先跑對應測試，再往下一階段推進。

本文件即為下一階段重構的主藍圖；後續若發生設計與實作衝突，以本文件中定義的模組邊界、phase 順序與驗收條件作為優先判準。

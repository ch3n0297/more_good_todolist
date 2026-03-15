# DESIGN

## 1. 系統目標與使用情境

`more_good_todolist` 的目標不是只做一個最小可用的 Todo List，而是把任務管理擴充成一個具備「任務生命週期 + 到期排程 + 站內通知 + 背景工作 + 重試紀錄 + 監控檢視」的工程型系統。

主要使用情境：

- 管理學習、日常生活、工作任務。
- 使用者可以建立任務、開始任務、暫停、續作、完成、重開。
- 任務除了建立與完成時間外，還能設定 `dueAt` 作為到期時間。
- 系統會透過背景工作定期掃描任務，判斷是否「即將到期」或「已逾期」。
- 掃描結果不直接依賴前端輪詢推導，而是由後端建立站內通知，讓 UI 可顯示通知中心與狀態提示。
- 若背景工作失敗，需要記錄失敗原因、重試次數與最後狀態，供後續監控與除錯。

## 2. 為什麼這個系統合理需要 Orchestration 模式

這個系統合理需要 Orchestration，而不是單一步驟生成，原因如下：

1. **跨模組設計相依**  
   前端、Next.js API、SQLite、背景排程器、通知模型、監控頁面、測試規格彼此耦合，若不先拆模組，很容易出現資料欄位與 API 契約不一致。

2. **狀態機與時間規則複合**  
   既有任務狀態流已包含 `todo -> in_progress -> paused -> completed -> reopen`；擴充後還要加入 `dueAt`、即將到期與逾期判定、通知去重、重試紀錄，邏輯不適合一次性粗暴產生。

3. **文件先行與分階段交付要求**  
   作業要求先完成文件，再進入實作，並強調多階段規劃、多步協作。這代表 AI 必須先做需求整理、再拆解任務、再逐步實作與驗證。

4. **需要多角色分工**  
   這個題目天然可拆成 Planner、Backend、Worker、Frontend、QA/Reviewer 等角色。每個角色的輸出都會成為下一階段輸入，符合 orchestration 的使用情境。

5. **測試與中間檢查不能省略**  
   除了 API 與 UI，還要驗證背景工作掃描、重試紀錄、通知建立條件，必須在每個階段做中間檢查與修正。

## 3. 專案範圍

### 3.1 目前已落地的核心範圍

- 任務建立、開始、暫停、續作、完成、重開。
- 依 `createdAt`、`completedAt` 做分類。
- SQLite 持久化。
- 單元測試、整合測試、E2E 測試基線。

### 3.2 下一階段擴充範圍

- 任務新增 `dueAt`。
- 背景工作每 5 分鐘掃描一次即將到期與逾期任務。
- 站內通知中心（僅站內，不做外部通知）。
- 通知建立規則與重複通知去重策略。
- 背景工作失敗重試與重試紀錄。
- 任務與工作執行狀態監控介面。

## 4. 系統模組切分

### 4.1 Frontend（React + Vite）

- Task Composer：建立任務與填寫 `dueAt`。
- Task List / Group Panel：依建立時間、完成時間分類顯示。
- Task Action Bar：開始、暫停、續作、完成、重開。
- Reminder Center：顯示即將到期與逾期通知。
- Monitor View：顯示背景工作最後掃描時間、最近失敗、重試次數。
- API Client：封裝任務、通知、監控 API。

### 4.2 Backend API（Next.js）

- Task Controller：驗證欄位、回傳標準化錯誤。
- Notification Controller：查詢通知、標記已讀。
- Monitor Controller：回傳最近工作執行結果。
- Health Controller：回傳 API / DB / Scheduler 狀態摘要。

### 4.3 Domain Service

- Task Service：負責任務狀態機與計時規則。
- Due Rule Service：負責即將到期、逾期判斷。
- Notification Service：負責通知建立與去重。
- Job Retry Service：負責失敗工作重試與紀錄。

### 4.4 Background Worker / Scheduler

- Scheduler Runner：固定每 5 分鐘觸發掃描。
- Due Scan Worker：找出距離 `dueAt` 24 小時內且未完成任務。
- Overdue Scan Worker：找出超過 `dueAt` 且未完成任務。
- Retry Runner：針對失敗作業執行重試。

### 4.5 Persistence（SQLite）

- `tasks`：任務資料與狀態。
- `notifications`：站內通知。
- `job_runs`：背景工作執行紀錄。
- `job_retry_events`：重試明細與失敗原因。

## 5. Orchestration 角色設計

| 角色 | 主要責任 | 輸出 |
| --- | --- | --- |
| Planner | 拆解階段、排序工作、辨識相依 | 任務計畫、階段里程碑 |
| Spec Curator | 將需求整理成文件與 API 規格 | `requirements`、`api-spec`、`DESIGN` |
| Backend Coder | 實作 Task / Notification / Monitor API | Domain 與 API 路由 |
| Worker Coder | 實作排程掃描、去重、重試紀錄 | Scheduler / Worker 模組 |
| Frontend Coder | 實作任務列表、通知中心、監控頁 | React 元件與 API client |
| QA / Reviewer | 撰寫測試、檢查狀態流、檢查回歸 | 單元 / 整合 / E2E 測試與 review 結論 |

## 6. 核心資料模型

### 6.1 Task

- `id`: string
- `title`: string
- `description`: string
- `priority`: `low | medium | high`
- `status`: `todo | in_progress | paused | completed`
- `createdAt`: datetime
- `startedAt`: datetime | null
- `completedAt`: datetime | null
- `dueAt`: datetime | null
- `elapsedSeconds`: number
- `updatedAt`: datetime

### 6.2 Notification

- `id`: string
- `taskId`: string
- `kind`: `due_soon | overdue | job_failed`
- `message`: string
- `createdAt`: datetime
- `readAt`: datetime | null
- `dedupeKey`: string

### 6.3 JobRun

- `id`: string
- `jobName`: `due_scan | overdue_scan | retry_runner`
- `status`: `success | failed | partial`
- `scheduledAt`: datetime
- `startedAt`: datetime
- `finishedAt`: datetime | null
- `attemptCount`: number
- `errorMessage`: string | null

### 6.4 JobRetryEvent

- `id`: string
- `jobRunId`: string
- `attempt`: number
- `status`: `scheduled | running | failed | success`
- `errorMessage`: string | null
- `createdAt`: datetime

## 7. 規則定義

### 7.1 任務狀態規則

- `todo -> in_progress`：開始任務。
- `in_progress -> paused`：暫停任務。
- `paused -> in_progress`：續作任務。
- `in_progress -> completed`：完成任務。
- `completed -> in_progress`：重開任務。

### 7.2 到期規則

- 任務可設定 `dueAt`，若未設定則不參與到期掃描。
- 距離 `dueAt` 小於等於 24 小時且尚未完成，視為「即將到期」。
- 超過 `dueAt` 且尚未完成，視為「逾期」。
- 背景工作每 5 分鐘掃描一次。

### 7.3 通知規則

- 本階段僅建立站內通知，不發送 Email / Webhook。
- `due_soon` 與 `overdue` 需避免重複灌入同類通知。
- 通知由背景工作建立，不由前端自行推導持久化結果。

### 7.4 重試規則（暫定）

- 背景工作失敗時需留下 `job_runs` 與 `job_retry_events`。
- 每個背景工作最多重試 3 次。
- 重試間隔固定為 5 分鐘，不採指數退避。
- 若第 3 次重試仍失敗，該次工作標記為 `failed`，並保留最後錯誤訊息。
- `job_retry_events` 需記錄每次重試的時間、狀態與錯誤原因，供監控頁查詢。

## 8. 資料流與控制流

```mermaid
flowchart LR
  U[使用者] --> FE[React Frontend]
  FE --> API[Next.js API]
  API --> TASK[Task Service]
  API --> NOTI[Notification Service]
  TASK --> DB[(SQLite)]
  NOTI --> DB
  SCH[Scheduler 每 5 分鐘] --> WORKER[Due/Overdue Scan Worker]
  WORKER --> TASK
  WORKER --> NOTI
  WORKER --> JOB[Job Retry Service]
  JOB --> DB
  FE --> MON[Monitor API]
  MON --> DB
```

### 8.1 任務建立與執行流程

1. 前端送出任務欄位與可選的 `dueAt`。
2. 後端建立任務，寫入 `createdAt`。
3. 使用者開始任務後，服務端寫入 `startedAt` 與計時基準。
4. 暫停、續作、完成、重開都由服務端控制合法狀態轉移。

### 8.2 背景掃描與通知流程

1. Scheduler 每 5 分鐘觸發掃描。
2. Worker 查出 `dueAt` 在未來 24 小時內、尚未完成任務。
3. Worker 查出已超過 `dueAt`、尚未完成任務。
4. Notification Service 建立 `due_soon` 或 `overdue` 通知。
5. 若工作失敗，將失敗原因與重試次數寫入紀錄。

### 8.3 監控流程

1. 前端監控頁查詢最近 `job_runs`。
2. 顯示最後執行時間、成功次數、失敗次數、最近錯誤訊息。
3. 讓使用者或開發者判斷背景工作是否正常運作。

### 8.4 重試控制流程

1. Worker 執行 `due_scan` 或 `overdue_scan` 時若發生例外，立即建立一筆 `job_runs` 失敗紀錄。
2. 系統建立對應的 `job_retry_events`，並排定下一次固定 5 分鐘後重試。
3. 每次重試都需增加 `attemptCount` 並寫入錯誤摘要。
4. 當重試成功時，更新 `job_runs.status = success`，並保留歷次重試事件。
5. 當累積達第 3 次仍失敗時，保留 `failed` 結果，供監控頁與後續人工檢查。

## 9. 任務拆解方式

### 階段 1：文件定稿

- 補齊需求、API、架構、測試規劃。
- 確認 `dueAt`、通知類型、掃描頻率、重試策略。

### 階段 2：共享模型與資料庫擴充

- 擴充 shared schema。
- 擴充 SQLite schema：`tasks.dueAt`、`notifications`、`job_runs`、`job_retry_events`。

### 階段 3：Backend / Domain

- 任務欄位擴充與到期規則。
- 通知查詢 API。
- 監控 API。

### 階段 4：Worker / Scheduler

- 建立掃描任務。
- 建立通知去重。
- 建立失敗重試與記錄。

### 階段 5：Frontend

- 任務建立畫面加入 `dueAt`。
- 通知中心與提醒標示。
- 監控頁顯示背景作業結果。

### 階段 6：測試與回顧

- 單元測試：到期判斷、通知去重、重試邏輯。
- 整合測試：API + DB + Worker。
- E2E：建立有到期時間的任務並驗證提醒流程。

## 10. 驗證策略

- **Unit Test**：驗證狀態轉移、時間計算、即將到期/逾期判定。
- **Integration Test**：驗證 API、SQLite、通知建立與工作紀錄。
- **E2E Test**：驗證使用者建立任務、檢視分類、接收站內通知。
- **Review Checkpoint**：每一階段完成後檢查文件、程式與測試是否一致。

## 11. 待確認事項

以下項目已先在設計中保留，但仍可再協作細化：

- 通知已讀是否支援批次清除。
- 監控頁是否需要顯示每日統計趨勢。
- 是否將背景工作獨立成單獨 process，或先以同 repo worker 方式執行。

## 12. 監控頁最小欄位設計

監控頁第一版至少顯示以下資訊：

- `lastRunAt`：最後一次背景工作執行時間。
- `successCount`：成功執行次數。
- `failureCount`：失敗執行次數。
- `latestErrorMessage`：最近一次錯誤摘要。

這樣的欄位設計可讓系統不只停留在功能實作，也能提供背景工作可觀測性，支撐後續除錯與驗收。

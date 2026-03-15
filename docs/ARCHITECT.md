# ARCHITECT

## 1. 目標與範圍
- 定義 Todo List 的實作架構藍圖，供後續開發與測試落地。
- 僅涵蓋任務生命週期與時間分類能力，不擴充與現有文件衝突的功能。

## 2. 已確認輸入
- 技術棧：React + Vite、Next.js、SQLite、TypeScript、Playwright。
- 規則：先文件後實作、子功能先測試、UI 灰黑白且禁用漸層。
- 核心能力：
  - 依建立時間分類。
  - 依完成時間分類。
  - 任務開始後計時。
  - 任務完成記錄機器時間。
- 由需求文件補齊的確認項：
  - 分類粒度使用日、月，`groupUnit` 預設 `day`。
  - 顯示本地時間。
  - 任務欄位包含標題、描述、優先級。
  - 任務流程允許暫停、重啟、重新開啟已完成。
  - `priority` 固定枚舉：`low`、`medium`、`high`。
  - `reopen` 後清空 `completedAt`，`elapsedSeconds` 延續累積。
  - 依 `completedAt` 分類時排除未完成任務。
  - 不需要分頁。
  - 不需要登入與權限控管。

## 3. 高層架構
```mermaid
flowchart LR
  U[使用者] --> FE[React Vite 前端]
  FE --> API[Next.js API]
  API --> SVC[Task Domain Service]
  SVC --> REPO[Task Repository]
  REPO --> DB[SQLite]
  SVC --> CLK[Machine Clock]
```

## 4. 模組責任
### 4.1 前端
- Task Composer：建立任務。
- Task List 與 Group Panel：依建立時間或完成時間分類呈現。
- Task Action Bar：開始、暫停、重啟、完成、重開。
- Timer View：顯示進行中任務計時與已完成任務累積秒數。
- API Client：封裝請求與錯誤轉譯。

### 4.2 後端
- Task Controller：輸入校驗與 HTTP 回應。
- Task Service：狀態轉移規則、計時邏輯、分類邏輯。
- Task Repository：SQLite 讀寫。
- Clock Provider：統一提供伺服器機器時間。

## 5. 資料模型
### 5.1 Task
- `id`: string
- `title`: string
- `description`: string
- `priority`: low | medium | high
- `status`: todo | in_progress | paused | completed
- `createdAt`: datetime
- `startedAt`: datetime | null
- `completedAt`: datetime | null
- `elapsedSeconds`: number
- `updatedAt`: datetime

### 5.2 分類輸出模型
- `classifyBy`: createdAt | completedAt
- `groupUnit`: day | month
- `groups[].groupKey`: 例如 2026-03-03 或 2026-03
- `groups[].items`: Task 陣列

## 6. 狀態流
```mermaid
stateDiagram-v2
  [*] --> todo
  todo --> in_progress: start
  in_progress --> paused: pause
  paused --> in_progress: resume
  in_progress --> completed: complete
  completed --> in_progress: reopen
```

狀態規則摘要
- 僅 `in_progress` 可 `complete`，完成時間由伺服器機器時間寫入。
- `elapsedSeconds` 由服務端計算與累積，前端只顯示。
- `reopen` 僅允許 `completed -> in_progress`，並清空 `completedAt`。
- `reopen` 後 `elapsedSeconds` 延續，不重置。
- 非法狀態轉移回傳 `409 invalid_state_transition`。

## 7. 資料流
1. 建立任務：前端送出欄位，後端建立 `todo` 並寫入 `createdAt`。
2. 開始任務：狀態轉 `in_progress`，寫入 `startedAt`，啟動計時基準。
3. 暫停與重啟：在 `in_progress` 與 `paused` 間轉換並累積秒數。
4. 完成任務：寫入 `completedAt` 與最終 `elapsedSeconds`。
5. 查詢任務：依 `classifyBy` 與 `groupUnit` 分組，支援排序。

## 8. 與現有 API 文件對齊
- 既有 API 已覆蓋：建立、開始、完成、查詢。
- 因需求已確認允許暫停、重啟、重開，已補充端點規格：
  - `POST /api/tasks/{id}/pause`
  - `POST /api/tasks/{id}/resume`
  - `POST /api/tasks/{id}/reopen`
- 查詢規格已收斂為：
  - `groupUnit`: `day | month`（預設 `day`）
  - `classifyBy=completedAt` 時排除未完成任務

## 9. 已定稿決策
- `reopen` 後清空 `completedAt`。
- `elapsedSeconds` 在 `reopen` 後延續累積。
- `priority` 枚舉固定為 `low`、`medium`、`high`。
- 依 `completedAt` 分類時，未完成任務排除。

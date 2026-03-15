# requirements

## 1. 文件目的與範圍
- 本文件定義 Todo List 專案的可實作需求基線，作為 API、架構與測試設計依據。
- 範圍涵蓋任務生命週期與時間分類：建立、開始、暫停、續作、完成、重開、查詢分類。
- 不含登入/權限控管與分頁能力。

## 2. 已確認需求
- 產品型態：Todo List 網頁，用於管理學習、日常生活、工作任務。
- 開發規則：
  - 文件完成前不進入實作。
  - 前端主題為灰黑白，禁止使用漸層。
  - 每個子功能需先完成測試，確認後再進下一步。
  - 開發過程需使用 Context7 確保內容維持最新參考。
- 技術框架：React + Vite（前端）、Next.js（後端）、SQLite（資料庫）、TypeScript、Playwright（E2E）。
- 時間與顯示：
  - `createdAt`、`startedAt`、`completedAt` 由伺服器機器時間產生。
  - 前端以本地時間顯示。
- 分類規則：
  - `groupUnit` 僅允許 `day`、`month`，預設 `day`。
  - 依 `completedAt` 分類時，未完成任務不納入結果。
- 任務欄位：`title`、`description`、`priority`。
- `priority` 固定枚舉：`low`、`medium`、`high`。
- 任務生命週期允許：`start`、`pause`、`resume`、`complete`、`reopen`。
- `reopen` 規則：
  - 重新開啟後清空 `completedAt`。
  - `elapsedSeconds` 延續累積，不歸零。

## 3. 功能需求（FR）
- FR-01 建立任務
  - 可建立包含 `title`、`description`、`priority` 的任務，初始狀態為 `todo`。
- FR-02 開始任務並啟動計時
  - 使用者可將 `todo` 任務開始為 `in_progress`，系統啟動計時。
- FR-03 暫停與續作
  - `in_progress` 任務可暫停為 `paused`；`paused` 任務可續作回 `in_progress`。
  - 暫停/續作過程需正確累積 `elapsedSeconds`。
- FR-04 完成任務並記錄機器時間
  - 僅 `in_progress` 任務可完成；完成時寫入 `completedAt`（伺服器機器時間）。
- FR-05 重開已完成任務
  - `completed` 任務可 `reopen` 回 `in_progress`。
  - `reopen` 後 `completedAt = null`，`elapsedSeconds` 維持既有累積值並繼續累加。
- FR-06 依建立時間分類
  - 系統可依 `createdAt` 進行分類與顯示，支援 `day`、`month`。
- FR-07 依完成時間分類
  - 系統可依 `completedAt` 進行分類與顯示，支援 `day`、`month`。
  - 未完成任務不納入 `completedAt` 分類結果。

## 4. 非功能需求（NFR）
- NFR-01 介面風格需以灰黑白為主。
- NFR-02 前端視覺禁止使用漸層效果。
- NFR-03 流程需遵循先文件後實作。
- NFR-04 流程需遵循子功能先測試再進下一步。
- NFR-05 查詢清單不需分頁。
- NFR-06 不需登入與權限控管。

## 5. 驗收標準
- AC-01（對應 FR-01）
  - 建立任務後狀態為 `todo`，且具備 `title`、`description`、`priority`、`createdAt`。
- AC-02（對應 FR-02）
  - `todo` 任務開始後轉為 `in_progress` 並開始累積秒數。
- AC-03（對應 FR-03）
  - 任務可於 `in_progress` 與 `paused` 間切換，秒數累積正確。
- AC-04（對應 FR-04）
  - 僅 `in_progress` 任務可完成；完成後必須寫入伺服器機器時間 `completedAt`。
- AC-05（對應 FR-05）
  - `completed` 任務重開後為 `in_progress`，`completedAt` 清空且 `elapsedSeconds` 延續。
- AC-06（對應 FR-06）
  - 任務建立於不同日期/月份時，可依 `createdAt` 正確分組顯示。
- AC-07（對應 FR-07）
  - 任務完成於不同日期/月份時，可依 `completedAt` 正確分組顯示，未完成任務被排除。

## 6. 已定稿規格摘要（原待確認事項結論）
- 分類粒度：`day`、`month`。
- `groupUnit` 預設值：`day`。
- 顯示時間：前端顯示本地時間。
- 任務最小欄位：`title`、`description`、`priority`。
- `priority` 枚舉固定：`low`、`medium`、`high`。
- 任務生命週期允許暫停、續作、重開已完成任務。
- 查詢清單不分頁。
- 不需登入與權限控管。

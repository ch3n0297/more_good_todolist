# testing-plan

## 1. 測試策略
- Unit
  - 驗證時間分類邏輯、狀態轉移規則、計時累積計算。
- Integration
  - 驗證 API 與資料庫互動，包含建立、開始、暫停、續作、完成、重開、查詢流程與錯誤碼。
- E2E（Playwright）
  - 驗證使用者從建立任務到重開任務的完整流程，含分類顯示與介面規範檢查。

## 2. 每層最小案例清單

### 2.1 Unit
- 正常
  - 任務建立後狀態為 `todo` 且有 `createdAt`。
  - `todo -> in_progress -> paused -> in_progress -> completed -> in_progress(reopen)` 合法轉移成功。
  - `reopen` 後 `completedAt` 清空且 `elapsedSeconds` 延續累積。
  - 依 `createdAt` 與 `completedAt` 可正確分組。
- 異常
  - `todo -> completed` 直接完成被拒絕。
  - `todo -> paused`、`paused -> completed` 被拒絕。
  - `completed` 任務再次開始、完成或暫停被拒絕。
  - 非法分類欄位參數被拒絕。
- 邊界
  - 無 `completedAt` 的任務參與 `completedAt` 分類時，必須被排除。
  - 同秒建立多任務時排序穩定性符合規格。
  - `groupUnit=day|month` 分類鍵值正確，預設值為 `day`。

### 2.2 Integration
- 正常
  - `POST /api/tasks` 建立成功並寫入資料庫（含 `description`、`priority`）。
  - `POST /api/tasks/{id}/start` 更新狀態與 `startedAt`。
  - `POST /api/tasks/{id}/pause`、`POST /api/tasks/{id}/resume` 可正確切換與累積秒數。
  - `POST /api/tasks/{id}/complete` 更新狀態與 `completedAt`、`elapsedSeconds`。
  - `POST /api/tasks/{id}/reopen` 轉回 `in_progress` 並清空 `completedAt`。
  - `GET /api/tasks` 可依 `classifyBy=createdAt|completedAt` 與 `groupUnit=day|month` 回傳正確分組。
- 異常
  - 不存在 `id` 回傳 `404 task_not_found`。
  - 非法狀態轉移回傳 `409 invalid_state_transition`。
  - 缺少必要欄位或參數非法回傳 `400 invalid_request`。
- 邊界
  - 大量任務下分類查詢結果結構不破壞。
  - 跨日期/跨月份任務分類鍵值正確。
  - `classifyBy=completedAt` 時未完成任務不回傳。

### 2.3 E2E
- 正常
  - 建立任務 -> 開始任務 -> 暫停 -> 續作 -> 完成 -> 重開 -> 在清單看到狀態、完成時間、累積秒數符合規則。
  - 切換依建立時間分類與依完成時間分類皆可正確呈現（未完成任務不出現在完成分類）。
- 異常
  - 對未開始任務執行完成操作，前端顯示錯誤並保持一致狀態。
- 邊界
  - 同分類群組內多任務顯示順序符合 API 排序設定。
  - `day`、`month` 兩種分類粒度可正確切換。
  - 介面樣式檢查：不出現 gradient，主色系符合灰黑白規則。

## 3. 需求 / API 對應表
| 測試案例 | 對應需求 | 對應 API |
| --- | --- | --- |
| 建立任務含描述與優先級 | FR-01 | `POST /api/tasks` |
| 開始任務啟動計時 | FR-02 | `POST /api/tasks/{id}/start` |
| 暫停與續作正確累積秒數 | FR-03 | `POST /api/tasks/{id}/pause`, `POST /api/tasks/{id}/resume` |
| 完成任務記錄機器時間 | FR-04 | `POST /api/tasks/{id}/complete` |
| 重開任務後清空完成時間且延續秒數 | FR-05 | `POST /api/tasks/{id}/reopen` |
| 可依建立時間分類（day/month） | FR-06 | `GET /api/tasks?classifyBy=createdAt&groupUnit=day|month` |
| 可依完成時間分類且排除未完成 | FR-07 | `GET /api/tasks?classifyBy=completedAt&groupUnit=day|month` |
| 非法狀態轉移被拒絕 | FR-02~FR-05 | `POST /api/tasks/{id}/start|pause|resume|complete|reopen` |

## 4. 進入條件 / 離開條件
- 進入條件
  - 需求文件與 API 規格已定稿至可測試程度。
  - 子功能測試案例已先撰寫（至少 Unit + Integration）。
- 離開條件
  - 當前子功能的 Unit、Integration、E2E 皆通過。
  - 發現缺陷已修復或明確記錄並獲同意。
  - 符合「子功能先測試再下一步」：未通過前不得進入下一子功能。

## 5. 待確認事項
- 測試資料重置策略（每測試案例後是否清庫）。
- `elapsedSeconds` 容許誤差範圍（特別是 E2E）。
- E2E 執行環境時間設定（固定時區或沿用機器時區）。
- UI 視覺規範檢查是否需自動化快照比對。

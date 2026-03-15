# api-spec

## 1. API 範圍與設計原則
- 範圍：定義任務生命週期最小 API，包含建立、開始、暫停、續作、完成、重開、查詢。
- 設計原則：
  - 以伺服器機器時間作為 `createdAt`、`startedAt`、`completedAt` 權威時間來源。
  - 任務狀態轉移必須受控，非法轉移回傳明確錯誤。
  - 查詢支援依建立時間或完成時間進行分類與排序。
  - `groupUnit` 僅支援 `day`、`month`，預設 `day`。
  - 依 `completedAt` 分類時，未完成任務排除。

## 2. 資料欄位定義
| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| id | string | 任務唯一識別碼 |
| title | string | 任務標題 |
| description | string | 任務描述 |
| priority | enum | `low` \| `medium` \| `high` |
| status | enum | `todo` \| `in_progress` \| `paused` \| `completed` |
| createdAt | string datetime | 建立時間（伺服器機器時間） |
| startedAt | string datetime \| null | 首次開始時間（伺服器機器時間） |
| completedAt | string datetime \| null | 完成時間（伺服器機器時間） |
| elapsedSeconds | number | 累積秒數（完成後為最終值，`reopen` 後延續） |
| updatedAt | string datetime | 最後更新時間（伺服器機器時間） |

## 3. 端點規格

### 3.1 建立任務
- `POST /api/tasks`

Request
```json
{
  "title": "完成 React 練習",
  "description": "把列表與計時器接好",
  "priority": "high"
}
```

Response `201 Created`
```json
{
  "id": "task_001",
  "title": "完成 React 練習",
  "description": "把列表與計時器接好",
  "priority": "high",
  "status": "todo",
  "createdAt": "2026-03-03T11:00:00+08:00",
  "startedAt": null,
  "completedAt": null,
  "elapsedSeconds": 0,
  "updatedAt": "2026-03-03T11:00:00+08:00"
}
```

### 3.2 開始任務
- `POST /api/tasks/{id}/start`

Request
```json
{}
```

Response `200 OK`
```json
{
  "id": "task_001",
  "status": "in_progress",
  "startedAt": "2026-03-03T11:05:00+08:00",
  "elapsedSeconds": 0,
  "updatedAt": "2026-03-03T11:05:00+08:00"
}
```

### 3.3 暫停任務
- `POST /api/tasks/{id}/pause`

Request
```json
{}
```

Response `200 OK`
```json
{
  "id": "task_001",
  "status": "paused",
  "elapsedSeconds": 120,
  "updatedAt": "2026-03-03T11:07:00+08:00"
}
```

### 3.4 續作任務
- `POST /api/tasks/{id}/resume`

Request
```json
{}
```

Response `200 OK`
```json
{
  "id": "task_001",
  "status": "in_progress",
  "elapsedSeconds": 120,
  "updatedAt": "2026-03-03T11:10:00+08:00"
}
```

### 3.5 完成任務
- `POST /api/tasks/{id}/complete`

Request
```json
{}
```

Response `200 OK`
```json
{
  "id": "task_001",
  "status": "completed",
  "completedAt": "2026-03-03T11:45:10+08:00",
  "elapsedSeconds": 2410,
  "updatedAt": "2026-03-03T11:45:10+08:00"
}
```

### 3.6 重開任務
- `POST /api/tasks/{id}/reopen`

Request
```json
{}
```

Response `200 OK`
```json
{
  "id": "task_001",
  "status": "in_progress",
  "completedAt": null,
  "elapsedSeconds": 2410,
  "updatedAt": "2026-03-03T12:00:00+08:00"
}
```

重開規則
- 僅 `completed` 可 `reopen`。
- `reopen` 後 `completedAt` 清空。
- `elapsedSeconds` 延續累積，不重置。

### 3.7 查詢任務
- `GET /api/tasks`

Query 參數
- `classifyBy`: `createdAt` \| `completedAt`（可選）
- `sortBy`: `createdAt` \| `completedAt`（可選，預設同 `classifyBy`；若未分類則預設 `createdAt`）
- `order`: `asc` \| `desc`（可選，預設 `desc`）
- `groupUnit`: `day` \| `month`（可選，預設 `day`）

分類/排序規格
- 當有 `classifyBy` 時，回傳分組結果；每組以時間鍵值 `groupKey` 表示。
- 當無 `classifyBy` 時，回傳平面陣列。
- `sortBy` 與 `order` 套用於群組順序及群組內任務順序。
- 當 `classifyBy=completedAt` 時，未完成任務（`completedAt = null`）不回傳。

Response `200 OK`（含分類）
```json
{
  "classifyBy": "createdAt",
  "groupUnit": "day",
  "groups": [
    {
      "groupKey": "2026-03-03",
      "items": [
        {
          "id": "task_001",
          "title": "完成 React 練習",
          "description": "把列表與計時器接好",
          "priority": "high",
          "status": "completed",
          "createdAt": "2026-03-03T11:00:00+08:00",
          "startedAt": "2026-03-03T11:05:00+08:00",
          "completedAt": "2026-03-03T11:45:10+08:00",
          "elapsedSeconds": 2410,
          "updatedAt": "2026-03-03T11:45:10+08:00"
        }
      ]
    }
  ]
}
```

## 4. 錯誤碼與失敗語義
| HTTP | code | 語義 |
| --- | --- | --- |
| 400 | `invalid_request` | 欄位缺漏、型別錯誤、查詢參數非法 |
| 404 | `task_not_found` | 任務不存在 |
| 409 | `invalid_state_transition` | 非法狀態轉移 |
| 500 | `internal_error` | 非預期伺服器錯誤 |

錯誤回應範例
```json
{
  "code": "invalid_state_transition",
  "message": "Task cannot be completed from current status",
  "details": {
    "taskId": "task_001",
    "currentStatus": "todo",
    "expectedStatus": "in_progress"
  }
}
```

非法狀態轉移（至少）
- `todo -> completed` 直接完成：拒絕，回傳 `409`。
- `todo -> paused`：拒絕，回傳 `409`。
- `paused -> completed`：拒絕，回傳 `409`。
- `in_progress -> in_progress` 重複開始：拒絕，回傳 `409`。
- `completed -> completed` 重複完成：拒絕，回傳 `409`。
- `completed -> paused`：拒絕，回傳 `409`。

## 5. 已確認結論
- API 支援建立、開始、暫停、續作、完成、重開、查詢。
- 查詢支援依建立時間與完成時間分類/排序。
- `groupUnit` 僅 `day`、`month`，預設 `day`。
- 完成時間使用服務執行機器時間。
- `priority` 固定為 `low`、`medium`、`high`。
- `reopen` 後清空 `completedAt`、`elapsedSeconds` 延續累積。
- `classifyBy=completedAt` 時排除未完成任務。

# more_good_todolist

以 Roo Code 協作完成的 Todo List 工程型專案，主題從基本任務管理擴充為具備任務生命週期、時間分類、排程提醒、背景工作、失敗重試紀錄與監控思維的系統。

## 作業定位

本專案對應作業要求的重點如下：

- 不是只做單一畫面的 Todo App，而是拆成文件、後端、前端、測試、背景工作等多階段工作。
- 透過文件先行，整理需求、API、架構與測試策略。
- 使用 Roo Code 的多步協作方式，逐步規劃、實作與檢查。

## 目前已完成的核心功能

- 任務建立
- 任務開始 / 暫停 / 續作 / 完成 / 重開
- 任務計時
- 依建立時間與完成時間分類
- SQLite 持久化
- Unit / Integration / E2E 測試基線

## 下一階段設計擴充

- 任務 `dueAt`
- 站內通知中心
- 到期與逾期掃描背景工作
- 失敗重試與工作紀錄
- 監控檢視

## Repository 結構

| 路徑 | 說明 |
| --- | --- |
| `frontend/` | React + Vite 前端 |
| `backend/` | Next.js API 與領域邏輯 |
| `shared/` | 前後端共用型別與 schema |
| `docs/` | requirements、API、架構與作業規格整理 |
| `e2e/` | Playwright 測試 |

## Reason / Spec / Implement 對照表

| 功能或決策 | Reason 來源文件 | Spec 來源文件 | Implement 落點 |
| --- | --- | --- | --- |
| 任務生命週期（start / pause / resume / complete / reopen） | `docs/requirements.md` | `docs/api-spec.md`、`docs/ARCHITECT.md` | `backend/src/lib/task-service.ts`、`backend/src/app/api/tasks/**`、`frontend/src/App.tsx` |
| 建立/完成時間分類與查詢參數 | `docs/requirements.md` | `docs/api-spec.md` | `backend/src/lib/task-service.ts`、`backend/src/lib/parse-query.ts`、`frontend/src/App.tsx` |
| SQLite 作為持久化儲存 | `docs/DESIGN.md` | `docs/ARCHITECT.md` | `backend/src/repository/sqlite.ts` |
| 灰黑白 UI、禁用漸層 | `docs/DESIGN.md` | `docs/requirements.md` | `frontend/src/styles/main.css` |
| 共享型別與資料契約 | `docs/api-spec.md` | `docs/ARCHITECT.md` | `shared/src/types.ts`、`shared/src/schemas.ts` |
| 子功能需搭配測試驗證 | `docs/Homework_rule.md` | `docs/testing-plan.md`、`docs/requirements.md` | `backend/tests/unit/`、`backend/tests/integration/`、`e2e/` |

## 設計文件

- 正式交付版設計文件：`DESIGN.md`
- Prompt 設計與成效報告草稿：`PROMPT.md`

## 備註

本專案目前已落地 Todo 任務生命週期核心；`DESIGN.md` 中額外描述的排程提醒、背景工作與監控模組，作為下一階段將專案提升為更完整 orchestration 題目的設計藍圖。

# PROMPT.md

## 1. 專案背景摘要

- 專案主題：Todo List / 任務管理系統。
- 目前核心：任務生命週期、計時、依建立/完成時間分類。
- 擴充方向：加入 `dueAt`、站內通知、背景掃描、失敗重試紀錄、監控需求。
- 目標：把專案敘述成需要文件規劃、模組切分、測試、背景工作協作的工程型系統。

---

## 2. 關鍵 Prompt 節錄與分析

### P-01 初始系統啟動 Prompt

**目的**

- 指定 Roo Code 扮演系統架構師、專案經理與工程團隊。
- 要求先規劃再實作。

**整理版 Prompt**

```text
你現在要扮演系統架構師 + 專案經理 + 開發團隊，幫我規劃並實作一個 Todo List 專案。
請先閱讀 repo 與需求文件，先提出階段計畫、模組切分、風險點與文件清單，確認後再開始實作。
```

**實際使用的 Prompt**

```text
你可以幫我看看目前的專案有沒有到 Homework_Rule.md 這樣的規定。
```

**Roo Code 實際回應摘要**

- Roo Code 先讀取 [`docs/Homework_rule.md`](docs/Homework_rule.md) 及現有文件、後端與前端程式。
- 接著用「功能面 / 文件面 / Orchestration 證據 / 交付物完整度」幾個角度進行盤點。
- 最後指出：目前功能不差，但作業真正重視的 [`PROMPT.md`](PROMPT.md:1)、Orchestration 證據、設計文件完整度與專案複雜度論證仍不足。

**這個 Prompt 是否有效**

- 有效。這個 Prompt 先把問題從「要不要重寫程式」轉成「目前差在哪裡」，讓後續補強工作有明確方向。
- 它也幫助我先看見作業評分重點不只在功能，而是在文件、Prompt 設計與多階段協作證據。

**是否需要修正與原因**

- 可以再修正成更明確的檢核格式，例如要求 Roo Code 直接產出「符合 / 不符合 / 風險 / 建議補件」表格。
- 如果一開始就要求對照 [`docs/Homework_rule.md`](docs/Homework_rule.md) 逐條檢查，會更利於後續交作業整理。

---

### P-02 Orchestration 規劃 Prompt

**目的**

- 讓 Roo Code 主動拆子任務。
- 安排實作順序。
- 說明每一階段要使用哪些工具。

**整理版 Prompt**

```text
請不要直接開始寫程式。
先用 Orchestration 思維把專案拆成文件、後端、前端、測試四個階段，說明每個階段的輸入、輸出、依賴與驗證方式。
每完成一階段，要做一次自我檢查後再進入下一階段。
```

**實際使用的 Prompt**

```text
我的 DESIGN.md 可能真的不夠強，所以請你和我協作，你可以多反問我，讓我們增加系統複雜度。
```

**Roo Code 實際回應摘要**

- Roo Code 沒有直接替我任意加功能，而是先把問題拆成多個決策點。
- 它先詢問我要把系統升級成哪一類型，接著再逐步確認提醒範圍、背景工作內容、`dueAt` 規則、掃描頻率、重試次數與監控欄位。
- 透過這種反問式流程，原本模糊的「增加複雜度」被收斂成可寫進 [`DESIGN.md`](DESIGN.md) 的架構方案。

**這個 Prompt 是否有效**

- 很有效。它直接觸發了多輪規格澄清，這正是 Orchestration 與單輪問答最大的差異。
- 也因為有先做決策收斂，後續文件補強才能維持一致，而不是隨意堆疊功能。

**是否需要修正與原因**

- 可以在 Prompt 中再加一句「請先提出 2 到 3 個可行架構方向與比較表」，讓協作更有選擇依據。
- 若同時要求每一輪問題都附上『這個決策會影響哪些模組』，會更工程化。

---

### P-03 文件先行 Prompt

**目的**

- 先補齊需求、API、架構文件，再開始實作。
- 避免程式先行導致規格不一致。

**整理版 Prompt**

```text
請先不要實作，先產出 requirements、api-spec、architecture 相關文件。
文件中要把任務狀態流、時間分類規則、資料欄位、測試策略寫清楚，確認後再動手寫程式。
```

**實際使用的 Prompt**

```text
那請你幫我先對目前的系統做 Prompt.md，並讓我做填寫，你再幫我補充。
```

**Roo Code 實際回應摘要**

- Roo Code 先建立 [`PROMPT.md`](PROMPT.md:1) 草稿，不急著碰 Git 或直接改程式。
- 內容先分成專案背景、關鍵 Prompt 類型、Prompt 成效評估與待補證據，讓我可以逐段回填。
- 後續又根據目前對話，把部分內容改寫成可交作業的草稿版。

**這個 Prompt 是否有效**

- 有效。它把原本難以整理的對話過程，轉成一個可以逐步補寫的結構化文件。
- 這也符合文件先行的需求，先整理思路與證據，再處理發版與 repo。

**是否需要修正與原因**

- 可以更明確指定輸出欄位，例如要求每段都必須含 Prompt 目的、Roo 回應、實際效果、修正方向。
- 若一開始就要求「請用本次實際對話先填一版草稿」，可以少掉來回等待。

---

### P-04 模組拆解與實作 Prompt

**目的**

- 指示 Roo Code 先做哪個模組。
- 讓後端、前端、測試能逐步前進，而不是整包同時產出。

**整理版 Prompt**

```text
請先實作後端核心狀態流與 API，完成後再做前端畫面，最後補測試。
每一個子功能都要先說明你會改哪些檔案、為什麼這樣拆、風險是什麼。
```

**實際使用的 Prompt**

```text
升級成『任務排程 + 到期提醒 + 背景工作』系統，加入排程器、通知流程、失敗重試與監控需求。

提醒只做站內通知與到期狀態檢查；背景工作負責掃描即將到期與逾期任務，並記錄失敗重試。

任務可設定 dueAt；距離到期 24 小時內算即將到期，到期後算逾期；背景工作每 5 分鐘掃描一次並建立站內通知。
```

**Roo Code 實際回應摘要**

- Roo Code 根據這組需求，把系統拆成前端、後端、Domain Service、Background Worker、Persistence 幾個模組。
- 它在 [`DESIGN.md`](DESIGN.md) 裡補出 Reminder Center、Monitor View、Notification Service、Scheduler Runner、Due Scan Worker、Overdue Scan Worker 等結構。
- 同時把 `tasks` 以外的 `notifications`、`job_runs`、`job_retry_events` 納入資料模型，使系統更像工程型專案而非單純 CRUD。

**這個 Prompt 是否有效**

- 有效。這組 Prompt 讓功能擴充不只是加畫面，而是連資料模型、工作流程與可觀測性一起擴充。
- 也讓系統從單一 Todo 功能，提升為需要多模組協作的系統。

**是否需要修正與原因**

- 建議再補上一句「請區分已落地實作與下一階段設計」，避免文件看起來像全部都已經完成。
- 若能同時要求產出「模組相依圖 + 風險點」，會更完整。

---

### P-05 測試 / 自我檢查 Prompt

**目的**

- 要求 Roo Code 在每一階段做測試與 review。
- 確保不是只寫功能、不驗證品質。

**整理版 Prompt**

```text
請在完成子功能後，先補單元測試或整合測試，再做自我檢查。
如果發現規格與實作不一致，先列出差異，再進行修正。
```

**實際使用的 Prompt**

```text
請把設計文件補強成可以支持後續測試與檢查的版本，並保留每個階段完成後要做 review checkpoint 的思路。
```

**Roo Code 實際回應摘要**

- Roo Code 在 [`DESIGN.md`](DESIGN.md) 中加入了驗證策略，將測試分成 Unit、Integration、E2E 與 Review Checkpoint。
- 它把「狀態轉移、時間計算、即將到期/逾期判定、通知建立、背景工作紀錄」納入驗證範圍。
- 雖然這段不是完整歷史原文回放，但忠實反映了本次協作中對測試與中間檢查的要求。

**這個 Prompt 是否有效**

- 有效。它讓文件不只描述功能，還說明要如何驗證功能與背景工作邏輯。
- 這對作業要求的工程思維與多步驗證很重要。

**是否需要修正與原因**

- 若有保留更早期的真實 Prompt，建議之後用真實原文替換這段整理版內容。
- 也可以補充「每一類測試對應哪個模組」讓證據更完整。

---

### P-06 修正方向 / 補強複雜度 Prompt

**目的**

- 當發現目前題目太像基本 Todo App 時，要求 Roo Code 提出更合理的工程化擴充方向。
- 把系統提升到更符合作業對 Orchestration 的要求。

**整理版 Prompt**

```text
目前系統複雜度可能不足以支撐 Orchestration 作業要求。
請你重新評估架構，提出一個仍以 Todo 為核心、但合理包含排程、通知、背景工作、監控或其他工程模組的升級方向，並說明為什麼需要多階段協作。
```

**實際使用的 Prompt**

```text
我的 DESIGN.md 可能真的不夠強，所以請你和我協作，你可以多反問我，讓我們增加系統複雜度。

背景工作最多重試 3 次，間隔採固定 5 分鐘；監控頁顯示最後執行時間、成功/失敗次數、最近錯誤訊息。
```

**Roo Code 實際回應摘要**

- Roo Code 先指出目前專案最大的風險是：功能雖完整，但還不夠明顯地需要 Orchestration。
- 接著它引導我把系統升級成包含排程、站內通知、背景工作、失敗重試與監控的設計。
- 最後把重試策略、監控欄位與控制流程寫進 [`DESIGN.md`](DESIGN.md)，讓複雜度有具體落點。

**這個 Prompt 是否有效**

- 非常有效。這是把作業從「功能完成」推進到「題目合理、可被評分」的關鍵 Prompt。
- 它不只是補文件，而是在補『為什麼這個專案值得用 orchestration 做』的論述基礎。

**是否需要修正與原因**

- 之後可以再補一個更明確的要求：請 Roo Code 直接把複雜度提升方案對映到 [`docs/Homework_rule.md`](docs/Homework_rule.md) 的評分項目。
- 若能請 Roo Code 另外產生「沒有 Orchestration 時會失敗在哪裡」的短文，報告會更完整。

---

## 3. Prompt 成效評估

### 3.1 哪些 Prompt 明顯提升了品質

- 「先檢查目前專案是否符合 [`docs/Homework_rule.md`](docs/Homework_rule.md)」這類 Prompt，明顯提升了方向感，因為它先指出缺口而不是盲目修改。
- 「請你和我協作、透過反問增加系統複雜度」這類 Prompt，最能展現 Orchestration 價值，因為它把模糊需求收斂成多輪設計決策。
- 「先幫我建立 [`PROMPT.md`](PROMPT.md:1) 草稿，讓我填再補充」也很有幫助，因為它把對話變成可交付文件。

### 3.2 哪些 Prompt 導致 Roo Code 走偏或效果不好

- 把文件補強、Git commit、GitHub 建 repo 混在同一輪要求裡，雖然節省描述，但會讓工作流變複雜。
- 實際執行時發現目前工作區不是獨立 Git 倉庫，而是巢狀在上層 repo 內，導致發版前還必須先處理 repo 邊界問題。
- 這表示與部署/版控有關的 Prompt，最好和文件設計拆開處理。

### 3.3 Orchestration 是否真的有幫助

- 有幫助。這次工作不是單純生成一份程式碼，而是先做規則盤點、再補交付文件、再擴充系統設計、最後才處理 Git 與 repo 發布。
- 若沒有多輪規劃與決策收斂，很容易只做出一個功能正常的 Todo App，卻無法滿足作業要求的工程協作證據。

### 3.4 如果不用 Orchestration，會卡在哪裡

- 會卡在需求不夠具體：例如系統到底要不要加排程、通知、重試、監控，若沒有逐步提問很難自然收斂。
- 會卡在文件與實作不同步：若直接實作，最後可能缺少 [`DESIGN.md`](DESIGN.md)、[`PROMPT.md`](PROMPT.md:1) 與作業論證。
- 會卡在 repo 發布風險：這次還額外發現 Git 倉庫邊界與遠端設定問題，若不分階段處理，很容易誤推到錯誤 repo。

---

## 4. Orchestration 多階段協作實證

本節整理 Roo Code 在本次協作中展現的多階段規劃與自主執行行為，佐以截圖說明，作為 Orchestration 模式的具體證據。

---

### 4.1 Roo Code 在 Orchestrator 模式下自主規劃新一輪子任務

**場景說明**

在完成前一輪 4 個任務之後，Roo Code 並未停止，而是主動分析尚未完成的工作，自行規劃下一輪任務清單：包括「研讀 DESIGN.md 整理系統目標」、「盤點目前架構模組化思路」、「規定加強版設計方案的調整建議」、「變更結果並在報告可執行的操作方向」。

**Orchestration 意義**

這不是單次問答。Roo Code 在不同輪次之間自主串聯任務，展現了 Orchestration 模式中「安排執行順序 → 完成後繼續規劃」的核心能力。

![Roo Code 完成前輪任務後自主規劃新一輪子任務](image.png)

---

### 4.2 Roo Code 切換為 project-research 角色進行結構盤點

**場景說明**

Roo Code 切換至 project-research 角色，在開始動手修改任何程式或文件之前，先系統性地規劃三層工作：「分析與探索」→「設計規劃優化」→「協助規劃 Architect mode 連結的後續任務」。每一層工作都有具體的子任務清單。

**Orchestration 意義**

Roo Code 主動決定自己的角色分配（research 在先），並把任務分層拆解，而不是直接產生程式碼。這正是 Orchestration 與單次問答的最大差異：有明確的「規劃 → 執行 → 驗證」階段切換。

![Roo Code 以 project-research 角色拆解三層子任務群](image-1.png)

---

### 4.3 Roo Code 輸出多層模組設計架構

**場景說明**

Roo Code 在完成分析後，自主輸出完整的模組設計，分成三個主要層次：
- **Domain Services**：Task Service、Due-Date Monitor、Notification Service、Due Scan Worker、Overdue Scan Worker
- **Worker/Scheduler**：Scheduler Runner、Notification Receiver、Retry Relay
- **Persistence**：Task Repository、Notification Repository、Job Run Repository、Retry Runner

**Orchestration 意義**

這不是把所有功能堆在同一個清單，而是依職責分層、依依賴關係排列。這種輸出格式本身就是 Orchestrator 思維的產物：先釐清邊界，再安排實作順序。

![Roo Code 輸出完整三層模組設計](image-2.png)

---

### 4.4 Roo Code 切換為 architect 角色規劃文件子任務

**場景說明**

Roo Code 主動切換為 architect 角色，規劃建立 `docs/ARCHITECT.md` 的工作。它明確說明「不直接進入 code mode 修改文件」，而是先進行 research 確認後再規劃，並提出 docs/ARCHITECT.md 應包含的內容：系統目標對比標準設計、模組邊界清晰化、完整 API 設計、各階段驗證方式。

**Orchestration 意義**

Roo Code 自主決定「文件產出」需要獨立的一個角色與一輪任務，而不是把它混在程式實作中。這種角色切換與任務隔離，正是 Orchestration 模式的核心特徵。

![Roo Code 切換為 architect 角色規劃文件子任務](image-3.png)

---

### 4.5 Roo Code 自主執行測試並完成 git commit

**場景說明**

在完成一個實作階段後，Roo Code 自主使用 `attempt_completion` 工具進行收尾，執行流程包含：
1. 執行 `npx vitest run` 對 4 個測試檔進行驗證（`shared-schemas`、`task-service`、`task-routes`、`sqlite-task-repository`）
2. 確認 git working tree 乾淨，無未提交變更
3. 完成 git commit，結束該實作階段

**Orchestration 意義**

Roo Code 不只是「寫完就停」，而是在每個階段結束後主動進行自我驗證（測試 + git 確認）。這展現了 Orchestration 要求的「進行中間檢查與修正」能力，也是加分方向中「Roo Code 能自主產生測試」的直接佐證。

![Roo Code 自主執行測試並完成 git commit](image-4.png)

---

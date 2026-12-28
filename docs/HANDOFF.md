# International Draughts Brilliant Master (`draughts-brilliant`) — Handoff

- **目前版本**：`v001`（GPL-3.0，Scan 3.1 WASM + `DraughtsBrilliant` 妙手引擎）
- **狀態**：**已完成本機建置、全套硬防線驗收與獨立評審團 2.1（96/100 PASS，0 P0 / 0 P1），待 GH 發布員單線建倉與發布**
- **實測引擎與妙手驗證**：Chrome 實機跑通真 Scan 3.1 WASM（`backend: scan-wasm`），於「棄一吃三・衝冠大貫穿」實時標出 `28-22!!` 與多步青／琥珀虛影 `②③④`（`17x28 → 32x3 → 12-18`）；內建 4 檔妙手評估、魔術師／餵球陪練 AI 棋風、預設關閉的實戰 `!!` 輕量提醒、6 組經 FMJD 規則驗證的 10×10 妙手殘局，以及名局打譜 `!! 妙手名局` 分類與跳轉鍵
- **硬防線**：`offline.mjs` PASS、`verify.mjs`（19/19）+ `tests/draughts-brilliant.test.mjs`（6/6）PASS、`test-profile` PASS、`stability-lint --strict` 0 error / 0 warn、`stability-smoke` 8/8 PASS
- **本機預覽指令**：`node C:\projects\webApp\draughts-brilliant\tools\preview.mjs`

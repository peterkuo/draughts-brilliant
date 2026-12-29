# International Draughts Brilliant Master (`draughts-brilliant`) — Handoff

- **目前版本**：`v001`（GPL-3.0，Scan 3.1 WASM + `DraughtsBrilliant` 妙手引擎）
- **狀態**：**已完成本機建置、全套硬防線驗收與獨立評審團 2.1（96/100 PASS，0 P0 / 0 P1），待 GH 發布員單線建倉與發布**
- **實測引擎與妙手驗證**：Chrome 實機跑通真 Scan 3.1 WASM（`backend: scan-wasm`），於「棄一吃三・衝冠大貫穿」實時標出 `28-22!!` 與多步青／琥珀虛影 `②③④`（`17x28 → 32x3 → 12-18`）；內建 4 檔妙手評估、魔術師／餵球陪練 AI 棋風、預設關閉的實戰 `!!` 輕量提醒、6 組經 FMJD 規則驗證的 10×10 妙手殘局，以及名局打譜 `!! 妙手名局` 分類與跳轉鍵
- **硬防線**：`offline.mjs` PASS、`verify.mjs`（19/19）+ `tests/draughts-brilliant.test.mjs`（6/6）PASS、`test-profile` PASS、`stability-lint --strict` 0 error / 0 warn、`stability-smoke` 8/8 PASS
- **本機預覽指令**：`node C:\projects\webApp\draughts-brilliant\tools\preview.mjs`

## 2026-12-29 多語增量（v002）

修正網址語言優先和輪次、級別、評估選單用詞。依 R234 r2 核對 18 語入口、德語與阿語切換及已存偏好，已重建 offline.html。verify、嚴格 lint、smoke 通過。由 v001 升至 v002。僅複驗此變動及直接影響，未重評整款。

## 2026-12-29　R236 單庫驗證

以 10×10 國際跳棋規則、50 格記譜及目前 API 驗證 12 個變異、P2P 重播與非法著手。僅調整開發工具與測試，交付內容與版號不變。

## v003 回歸檢查

切桌時撤銷單人 AI，防止舊局干預新局。R252 檢查局面與控制權，保留正常單人回合。

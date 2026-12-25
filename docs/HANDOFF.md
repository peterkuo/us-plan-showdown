# us-plan-showdown 接手紀錄

## 施工前查核與適用條件

- 查核日期：2026-12-25
- 適用規範：`webapp-kit` 共用規範（`AGENTS.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`、`docs/TASTE.md`）。
- 地區分類：**(A) 類硬法規／硬格式地區限定 App**，地區代碼 `US`（`data-region="US"`）。
- 語系與豁免：依 `languages.md` (A) 類豁免，產品 UI 僅提供 `en`（`en-US` 美式英文），非支援語系一律安全回退 `en`；`tools/directory-names.json` 仍提供完整 18 語系名稱。
- 分享按鈕（R053）：本工具屬帶參數試算／分享型，主頁頂部提供「Share」按鈕，將方案參數編碼至 URL `#` fragment（零上傳）。
- Beta 狀態：首版採 `v001 · Beta`（`version.js` 為 `v001`，介面顯示 `v001 · Beta by TaiOne`）。

## 預覽編號

- 本輪預覽與首發版號：`v001`（顯示 `v001 · Beta`）。

## 歷史版本

- 首版 `history/index.json` 為 `[]`，待後續改版時由 `tools/publish.mjs` 自動封存舊版。

## 正式站瀏覽統計

- 使用 `taione` 的 GoatCounter，限定正式站 `/us-plan-showdown/` 及其 `index.html`，排除本機、離線與 URL 參數／fragment。

## 共用測試清單與 GitHub 公開目錄

- `tools/directory-names.json` 已填齊 18 語系名稱並註明美國／US 地區。
- 公開清單標記為 `data-region="US"`，並帶 `Beta` 標記；透過 `publish-app.mjs us-plan-showdown --publish --queue` 投遞至 `webApps` 佇列等待公關批次回合同步。

## GitHub 儲存庫、分支、Pages 來源、正式網址

- 擁有者：`peterkuo`
- 儲存庫：`peterkuo/us-plan-showdown`（公開）
- 分支與來源：`main` 根目錄 (`/`)
- 正式網址：`https://peterkuo.github.io/us-plan-showdown/`

## 本機預覽、測試、建置及發布指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## 已測項目與結果、實機待測項目

- **單元與架構檢查 (`node --test tools/verify.mjs`)**：19/19 PASS（涵蓋 2026 IRS 試算、分段線性黃金交叉求解、超額 HSA 節稅上限警示、`#` URL 往返、US-only 回退、`offline.html` 單檔、SW 快取隔離、GoatCounter 隔離、18 語公開名稱、零孤兒控件）。
- **靜態穩定檢查 (`stability-lint.mjs us-plan-showdown --strict`)**：PASS（0 error, 0 warn）。
- **無頭瀏覽器 5 關混沌煙霧 (`stability-smoke.mjs us-plan-showdown`)**：PASS 5/5 gates（clean-load、corrupt-storage 自癒、3 視窗零水平溢位、offline-mode、rapid-clicks）。
- **無頭瀏覽器 E2E 與 `file://` 單檔離線互動檢查**：0 `console.error`/`pageerror`，`?lang=ar` 安全回退 `en`（`dir="ltr"`），Family＋Age 55+ 切換（`$9,750` 上限）重整還原、歸零與復原（Undo）、手機 `390x844` 零溢位（`scrollWidth=390`、`shareBtn=44px`）、`file://` 開啟 `offline.html` 互動正常。
- **實機待測項目**：iPhone/iPad Safari 與 Android Chrome 實機加入主畫面與直橫向手感檢查。

## 已知限制與下一步

- 因本機 `gh` OAuth 憑證未含 `workflow` 權限，首版推送已自 Git 移除範本 `.github/workflows/verify.yml`（不影響本地 `node --test tools/verify.mjs` 與 Pages 運作）。
- 模型為 80/20 年度總花費曲線：採 IRS Rev. Proc. 2025-19（2026 年度）自付額與 HSA 上限，未細分單次門診定額 Co-pay 覆寫、HSA 投資複利或不同自付額類型（Embedded vs Aggregate Family Deductible）。
- 下一步：待使用者／實機檢視與 5 角色黑盒假人驗貨（Persona QA）後，再決定是否移除 `Beta` 標記升版發布。

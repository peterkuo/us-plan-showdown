# us-plan-showdown 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `us-plan-showdown` 專案專屬知識（純標準 Markdown、隨專案 Git 保存）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓美國上班族與家庭在零帳號、零上傳、零保險導流推銷（zero lead-gen）的前提下，1 秒看懂 HDHP+HSA（含雇主匹配與免稅節稅）與 PPO 在 $0–$50k 年度醫療支出區間的真實淨成本曲線與黃金交叉點。

### 🏛️ 不可動憲法原則
- 嚴格 100% 本機運算、零後端、零外部 CDN、零導流表單。
- 屬於 (A) 類硬地區限定（`US` / `data-region="US"`），UI 僅提供地道美式英文（`en-US`）。
- 結果區與「？」說明必附非正式稅務／醫療／法律建議免責聲明及年度 IRS 法源出處。

### 🗣️ 真人關鍵原話摘錄
- 2026-12-25：「Plots total annual out-of-pocket cost curves from $0 to $50k comparing HDHP+HSA (with employer match and tax savings) vs PPO across deductible, coinsurance, and OOP max. 100% local, zero lead-gen.」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- 2026-12-25｜2026 IRS 法定常數來源｜採用 IRS Revenue Procedure 2025-19：2026 年 HSA 總上限（雇主＋個人合計）為 Self-Only $4,400 / Family $8,750（55 歲以上另加 $1,000 Catch-up）；HDHP 最低自付額 $1,700 / $3,400，最高自付上限 $8,500 / $17,000。若個人輸入超過剩餘額度，節稅計算僅計入法定合規額度並顯示超額警示，避免高估節稅。
- 2026-12-25｜分段線性解析求解｜兩方案在 $0–$50k 區間皆為分段線性函數（折點僅在兩者的自付額與達 OOP Max 之支出點），因此直接用分段點解析計算交點，準確度 100%、無取樣誤差且 SVG 僅需數個頂點。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- 2026-12-25｜首版標記 `v001 · Beta`｜`version.js` 維持 `v001` 以相容 `webapp-kit` 工具鏈（`prepare-preview.mjs`、`publish.mjs`、`sw.js`），僅於畫面與說明文字顯示 `v001 · Beta`。
- 2026-12-25｜`history.mjs` 儲存隔離相容｜`app.js` 僅使用 `localStorage.getItem/setItem/removeItem(key)`，不在註解或變數提及裸 `localStorage` 字樣，確保歷史封存打包驗證通過。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）

- 2026-12-28 · v004 · 家庭與個人方案原先用整段中點判定勝負，未在保費曲線交點切開。先插入交點再統一圖表、推薦和差額，費用顯示至美分。驗家庭 6217／6218／6219／6400、個人 3216／3217、交點平手及單檔目錄連結。2026 限額依 https://www.irs.gov/pub/irs-drop/rp-25-19.pdf。阻擋雇主提撥超額並停用分享，個人提撥 143、支出 2528 兩方案同價，以美分比對。

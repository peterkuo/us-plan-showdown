# us-plan-showdown 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes us-plan-showdown`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護，不在多個專案重複改寫。
- 只有本產品負責窗口可依授權改本產品。

## 本專案特有需求與 (A) 類硬地區限定紀錄

- **分類依據**：依 `webapp-kit/languages.md`，本專案屬於 **(A) 類硬法規／硬格式地區限定 App**，專為美國（`US`）健康保險制度（HDHP+HSA 與 PPO 保費、自付額、共付比例、自付上限、雇主 HSA 匹配與薪資免稅節稅試算，依循 IRS Rev. Proc. 2025-19 2026 年度法定上限）設計。
- **地區代碼（ISO 3166-1 alpha-2）**：`US`，於公開清單 `webApps` 標註 `data-region="US"`。
- **語系豁免與回退策略**：適用 (A) 類「免硬翻 18 語系 UI」豁免條款。產品內文 UI 僅提供美式英文（`en` / `en-US`）；仍保留 `?lang=` 與語言選單結構，任何非支援語系（如 `zh-TW`、`de`、`ar`）一律安全回退至 `en`，確保制度術語準確且避免錯誤翻譯。
- **公開清單 18 語系名稱**：`tools/directory-names.json` 維持完整 18 語系簡短名稱，並標註適用地區（US／美國），供 `webApps` 公開目錄收錄與地區排序使用。
- **Beta 標記**：首版先標記為 `v001 · Beta`（`version.js` 維持 `v001`，畫面頁首與說明顯示 `v001 · Beta`），待後續走過 5 角色黑盒假人驗貨（Persona QA）後再評估轉正。
- **法規／稅務免責聲明**：結果區底部與「？」說明頁均明確標示「Local estimate only — not official tax, legal, or medical advice.」及所依據之 2026 IRS Rev. Proc. 2025-19 常數來源。

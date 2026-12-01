# MORI — 窗簾與軟裝規劃（v2 概念改版示範）

虛構軟裝品牌 **MORI** 的小眾雜誌感改版示範站（React + TypeScript + Vite）。  
本站為純前端靜態網站，**不需要任何 API Key、後端或外部 CDN（零 Google Fonts / YouTube / gstatic 依賴）**，大陸與海外網路環境皆可直接開啟。

> **示範邊界聲明**：本專案為虛構品牌教學示範，未放置真實或虛構之 LINE、Email、電話、正式網域、表單送出與成效數據。「空間需求 Brief」所選資料僅留在瀏覽器本機，不會傳送至任何伺服器。

---

## 本機開發與建置

需求：Node.js 18+

```bash
# 1. 安裝相依套件
npm install

# 2. 啟動本機開發伺服器（預設 http://localhost:3000）
npm run dev

# 3. 建置正式靜態檔
npm run build

# 4. 本機預覽建置結果（預設 http://localhost:4173）
npm run preview
```

- **輸出資料夾**：`dist/`（包含已打包的 HTML、JS、CSS、字型與 `assets/mori/*.webp` 圖片）。

---

## 部署到 GitHub Pages 注意事項

1. **相對路徑 `base` 已預設處理**：
   - `vite.config.ts` 已設定 `base: './'`，且所有本機圖片皆透過 `import.meta.env.BASE_URL` 解析、字型由 Vite 打包為相對路徑。
   - 因此將 `dist/` 靜態檔案直接部署到根網域（`/`）或任何專案子路徑（例如 `https://<username>.github.io/mori-soft-furnishing-v2/`）都能正常載入圖片與字型。
2. **若偏好固定子路徑**：
   - 也可將 `vite.config.ts` 的 `base` 改為 `'/mori-soft-furnishing-v2/'`（須與 repo 名稱一致並含前後斜線），再重新執行 `npm run build`。
3. **建議部署方式**：
   - 使用 GitHub Actions 建置後部署 `dist/`，或將 `dist/` 內容推送至 `gh-pages` 分支，並在 Repo `Settings → Pages` 指定來源。

---

## v2 改版區塊清單

1. **單行毛玻璃導覽列（Header）**：精簡為品牌標誌 + 4 個單行錨點 + 日／夜主題切換 + 「空間需求」主按鈕（手機端 56px 高度並收合選單）。
2. **非對稱分割首屏（Hero）**：低飽和礦物色系底色 + WebGL2 軟質織品等高線背景（手機窄螢幕、節省流量、減少動態或不支援 WebGL2 時自動降級為純 CSS 礦物紋理）；右側加入微傾角空間舞台與三款布色氛圍切換（霧松綠／礦物灰／原色亞麻）。
3. **四段空間光影轉場（Showcase）**：桌機版以 GSAP ScrollTrigger + Lenis 呈現全螢幕捲動橫向遮罩轉場；手機版改為不鎖定捲動的觸控點擊切換，並保留「情境示意」標示。
4. **日照白紗 vs. 夜間遮光對比滑桿（Light Comparison）**：支援滑鼠／觸控拖曳、鍵盤方向鍵與三段快速切換（日照柔光／雙層過渡／夜間遮光）。
5. **非對稱三格工藝 Bento（Craft）**：整合 `01 光線規劃`、`02 織品配置` 與互動式 `03 垂墜與軌道幾何` 蛇形折度線框畫布（離開視窗自動暫停渲染）。
6. **服務流程與 Evidence-First 貿易觀點（Process & Principles）**：採無巢狀卡片的極簡細線列表排版，完整保留 `Evidence first / Human confirmed / Traceable by design` 三原則與示範聲明。
7. **空間需求 Brief 側邊工作台（Space Brief Drawer）**：整合原 `/brief/` 互動整理器，支援底部快速選空間進入、即時生成現場確認清單與一鍵複製摘要（純瀏覽器本機運作，取代原假表單與 LINE 佔位）。
8. **素材與字型最佳化**：所有圖片壓縮為本機 WebP（總量約 626 KB，較原 PNG 縮減逾 90%）；英數字型本機打包、中文字型採系統無襯線堆疊。

---

## 實機檢視截圖

- 桌機 1440px：`docs/screenshots/desktop-1440.png`
- 手機 390px：`docs/screenshots/mobile-390.png`

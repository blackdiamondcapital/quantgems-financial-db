# QuantGems® 金融資料庫

Prime 企業版多表資料瀏覽器：Neon 台股資料庫（股價、法人、月營收、三大報表、權證等 17 張白名單表），支援篩選、分頁與 Excel 匯出。

**正式站：** https://db.quantgems.com

## 架構

| 元件 | 位置 |
|------|------|
| 本 repo（前端） | Vue 3 + Vite，部署於 Vercel `quantgems-financial-db` |
| 資料 API | QuantGems 主站後端 `/api/findb/*`（Render） |
| 登入／方案 | 主站 OAuth（Prime／Admin） |

API 路由與白名單表定義在 [Quantgems 主站1](../Quantgems%20主站1/backend/server/routes/findb.js)。

## 本機開發

1. 啟動主站後端（含 `/api/findb`）：

```bash
cd "../Quantgems 主站1"
npm run server
# http://localhost:3002
```

2. 啟動本站前端：

```bash
npm install
cp .env.example .env
npm run dev
# http://localhost:5182
```

或從主站 repo 一次啟動：

```bash
cd "../Quantgems 主站1"
npm run dev:full:findb
```

## 環境變數

| 變數 | 說明 |
|------|------|
| `VITE_BACKEND_URL` | 主站 Render 後端（OAuth + `/api/findb`） |
| `VITE_SITE_URL` | 本站 origin（`https://db.quantgems.com`） |
| `VITE_MAIN_SITE_URL` | 主站（`https://www.quantgems.com`） |

主站後端 CORS／OAuth 需放行 `https://db.quantgems.com` 與 `http://localhost:5182`。

## 部署 Vercel

- **Project：** `quantgems-financial-db`
- **Root Directory：** 本 repo 根目錄
- **Build：** `npm run build` → `dist`
- **Production env：** 三個 `VITE_*` 變數（見 `.env.example`）

```bash
vercel link --project quantgems-financial-db
vercel --prod
```

## 功能

- Google 登入（與主站同一套 token）
- 17 張 Neon 白名單表目錄（主檔／行情／營收／財報／權證）
- 代號、日期、財報期、關鍵字篩選 + 分頁
- 依篩選匯出 Excel（上限 5,000 列）
- RWD 手機／桌機

僅供研究參考，不構成投資建議。

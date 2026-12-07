# MarketPulse — Real-Time Stock Market & Portfolio Dashboard

An institutional white-and-blue FinTech market terminal, interactive charting engine, virtual paper-trading desk, and portfolio analytics dashboard built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**.

Zero external API keys are required — MarketPulse automatically seeds realistic Indian (`NSE`/`BSE`) and US (`NASDAQ`/`NYSE`) equities, historical OHLCV series, sample portfolio holdings, and ₹10,00,000 virtual cash into a local JSON store (`data/market-db.json`) on first run.

---

## Features

- **Market Overview & Live Index Marquee**: Live-simulated `NIFTY 50`, `SENSEX`, `S&P 500`, and `NASDAQ` index deltas with USD/INR reference pricing.
- **Interactive OHLCV Charting**: Switchable **Area** and **Candlestick** SVG charts with volume histogram, previous-close reference line, interactive crosshair OHLC readout, and `1D`, `1W`, `1M`, `1Y` timeframes.
- **Live Market Tick Simulation**: Toggleable live market feed (or manual `Tick` pulse) that updates equity prices, index deltas, intraday charts, mark-to-market P&L, and price alert triggers smoothly.
- **Sector Heatmap & Market Movers**: Clickable sector performance tiles and Top Gainers / Top Losers leaderboard across 16 Indian & US equities (`RELIANCE`, `TCS`, `HDFCBANK`, `INFY`, `ICICIBANK`, `TATAMOTORS`, `SUNPHARMA`, `ITC`, `AAPL`, `NVDA`, `MSFT`, `TSLA`, `AMZN`, `GOOGL`, `JPM`, `LLY`).
- **Virtual Paper-Trading Desk**: Execute instant Market Buy and Market Sell orders starting with **₹10,00,000** virtual cash, live balance & position validation, and quick quantity presets.
- **Portfolio Analytics & CSV Ledger**: Real-time unrealized/realized P&L KPIs, interactive Holding/Sector Asset Allocation donut chart, and downloadable CSV trade execution ledger (`/api/portfolio?format=csv`).
- **Custom Watchlist & Price Alerts**: Manage starred tickers in a responsive sidebar/mobile drawer and configure `ABOVE` / `BELOW` price alerts with visual toast notifications when targets cross.

---

## Quick Start

### Prerequisites
- Node.js 20+ and npm

### Setup & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

On first request, MarketPulse automatically creates `data/market-db.json` with seeded market data, sample positions, and `₹10,00,000.00` virtual cash.

### Production Build

```bash
npm run build
npm start
```

---

## REST API Endpoints

| Endpoint | Methods | Description |
| :--- | :--- | :--- |
| `/api/stocks` | `GET`, `POST` | Query equities (`?q=`, `?sector=`, `?market=IN\|US`), simulate market ticks (`POST` `{ "action": "tick" }`), or reset seed (`POST` `{ "action": "reset" }`). |
| `/api/portfolio` | `GET`, `POST` | Retrieve portfolio summary, holdings, and trade ledger (`?format=csv` downloads CSV). Execute Buy/Sell orders (`POST` `{ symbol, side, quantity }`). |
| `/api/watchlist` | `GET`, `POST`, `DELETE` | Fetch, add/toggle (`POST`), or remove (`DELETE`) tickers from the persisted watchlist. |
| `/api/alerts` | `GET`, `POST`, `PATCH`, `DELETE` | Create target price alerts (`ABOVE`/`BELOW`), re-arm/trigger (`PATCH`), or delete (`DELETE`) alerts. |

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── alerts/route.ts       # Price alert CRUD & trigger management
│   │   ├── portfolio/route.ts    # Paper-trading execution, P&L & CSV export
│   │   ├── stocks/route.ts       # Stock screener, indices & live tick simulation
│   │   └── watchlist/route.ts    # Custom watchlist persistence
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AllocationDonut.tsx       # Interactive SVG asset allocation chart
│   ├── MarketOverviewWidgets.tsx # Sector heatmap, gainers/losers & screener table
│   ├── MarketPulseApp.tsx        # Main FinTech terminal & mobile drawers
│   ├── PortfolioAnalytics.tsx    # KPIs, holdings & CSV trade ledger
│   ├── PriceChart.tsx            # Area & Candlestick SVG chart with crosshairs
│   ├── Sparkline.tsx             # Inline 1D trend sparkline
│   ├── StockDetailPanel.tsx      # Quote header, fundamentals & 52W range bar
│   ├── TickerMarquee.tsx         # Top index bar (NIFTY 50, SENSEX, S&P 500, NASDAQ)
│   ├── ToastContainer.tsx        # Price alert & order execution toasts
│   ├── TradingDesk.tsx           # Paper-trading order ticket with validation
│   └── WatchlistAndAlerts.tsx    # Watchlist & Price Alert manager
└── lib/
    ├── db.ts                     # JSON persistence (`data/market-db.json`) & tick engine
    ├── format.ts                 # INR / USD / tabular formatters
    ├── seed.ts                   # Deterministic NSE/BSE & US equity seed generator
    └── types.ts                  # Shared TypeScript interfaces
```

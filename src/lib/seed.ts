import { round2 } from "./format";
import {
  MarketDatabase,
  MarketIndex,
  OhlcvBar,
  Stock,
  TimeframeKey,
} from "./types";

function hashSymbol(symbol: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < symbol.length; i++) {
    h ^= symbol.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface StockSeedSpec {
  symbol: string;
  name: string;
  exchange: "NSE" | "BSE" | "NASDAQ" | "NYSE";
  market: "IN" | "US";
  currency: "INR" | "USD";
  sector: string;
  price: number;
  prevClose: number;
  avgVolume: number;
  marketCap: string;
  marketCapUsdB: number;
  peRatio: number;
  eps: number;
  dividendYield: number;
  beta: number;
  volatility: number;
  yearTrend: number;
}

const STOCK_SPECS: StockSeedSpec[] = [
  {
    symbol: "RELIANCE",
    name: "Reliance Industries Ltd.",
    exchange: "NSE",
    market: "IN",
    currency: "INR",
    sector: "Energy & Materials",
    price: 2948.6,
    prevClose: 2896.25,
    avgVolume: 9450000,
    marketCap: "₹19.95L Cr",
    marketCapUsdB: 236,
    peRatio: 28.4,
    eps: 103.82,
    dividendYield: 0.34,
    beta: 1.08,
    volatility: 0.015,
    yearTrend: 0.19,
  },
  {
    symbol: "TCS",
    name: "Tata Consultancy Services",
    exchange: "NSE",
    market: "IN",
    currency: "INR",
    sector: "Technology",
    price: 4182.4,
    prevClose: 4128.9,
    avgVolume: 2840000,
    marketCap: "₹15.13L Cr",
    marketCapUsdB: 179,
    peRatio: 31.2,
    eps: 134.05,
    dividendYield: 1.42,
    beta: 0.79,
    volatility: 0.013,
    yearTrend: 0.14,
  },
  {
    symbol: "HDFCBANK",
    name: "HDFC Bank Ltd.",
    exchange: "NSE",
    market: "IN",
    currency: "INR",
    sector: "Financial Services",
    price: 1764.85,
    prevClose: 1742.1,
    avgVolume: 14800000,
    marketCap: "₹13.42L Cr",
    marketCapUsdB: 159,
    peRatio: 19.6,
    eps: 90.04,
    dividendYield: 1.11,
    beta: 0.92,
    volatility: 0.014,
    yearTrend: 0.11,
  },
  {
    symbol: "INFY",
    name: "Infosys Ltd.",
    exchange: "NSE",
    market: "IN",
    currency: "INR",
    sector: "Technology",
    price: 1894.3,
    prevClose: 1916.7,
    avgVolume: 6720000,
    marketCap: "₹7.86L Cr",
    marketCapUsdB: 93,
    peRatio: 27.8,
    eps: 68.14,
    dividendYield: 2.05,
    beta: 0.88,
    volatility: 0.016,
    yearTrend: 0.21,
  },
  {
    symbol: "ICICIBANK",
    name: "ICICI Bank Ltd.",
    exchange: "BSE",
    market: "IN",
    currency: "INR",
    sector: "Financial Services",
    price: 1312.5,
    prevClose: 1291.4,
    avgVolume: 11200000,
    marketCap: "₹9.24L Cr",
    marketCapUsdB: 109,
    peRatio: 18.9,
    eps: 69.44,
    dividendYield: 0.76,
    beta: 0.96,
    volatility: 0.015,
    yearTrend: 0.26,
  },
  {
    symbol: "TATAMOTORS",
    name: "Tata Motors Ltd.",
    exchange: "NSE",
    market: "IN",
    currency: "INR",
    sector: "Automotive & EV",
    price: 842.75,
    prevClose: 861.4,
    avgVolume: 13400000,
    marketCap: "₹3.10L Cr",
    marketCapUsdB: 37,
    peRatio: 11.4,
    eps: 73.93,
    dividendYield: 0.71,
    beta: 1.32,
    volatility: 0.022,
    yearTrend: 0.09,
  },
  {
    symbol: "SUNPHARMA",
    name: "Sun Pharmaceutical Ind.",
    exchange: "NSE",
    market: "IN",
    currency: "INR",
    sector: "Healthcare & Pharma",
    price: 1814.2,
    prevClose: 1790.6,
    avgVolume: 2150000,
    marketCap: "₹4.35L Cr",
    marketCapUsdB: 51,
    peRatio: 38.7,
    eps: 46.88,
    dividendYield: 0.74,
    beta: 0.65,
    volatility: 0.012,
    yearTrend: 0.31,
  },
  {
    symbol: "ITC",
    name: "ITC Ltd.",
    exchange: "BSE",
    market: "IN",
    currency: "INR",
    sector: "Consumer & Retail",
    price: 478.9,
    prevClose: 474.15,
    avgVolume: 15900000,
    marketCap: "₹5.98L Cr",
    marketCapUsdB: 71,
    peRatio: 28.1,
    eps: 17.04,
    dividendYield: 2.87,
    beta: 0.62,
    volatility: 0.011,
    yearTrend: 0.08,
  },
  {
    symbol: "AAPL",
    name: "Apple Inc.",
    exchange: "NASDAQ",
    market: "US",
    currency: "USD",
    sector: "Technology",
    price: 238.45,
    prevClose: 235.12,
    avgVolume: 48200000,
    marketCap: "$3.61T",
    marketCapUsdB: 3610,
    peRatio: 35.6,
    eps: 6.7,
    dividendYield: 0.43,
    beta: 1.18,
    volatility: 0.014,
    yearTrend: 0.24,
  },
  {
    symbol: "NVDA",
    name: "NVIDIA Corporation",
    exchange: "NASDAQ",
    market: "US",
    currency: "USD",
    sector: "Technology",
    price: 142.8,
    prevClose: 137.9,
    avgVolume: 218000000,
    marketCap: "$3.50T",
    marketCapUsdB: 3500,
    peRatio: 54.2,
    eps: 2.63,
    dividendYield: 0.03,
    beta: 1.66,
    volatility: 0.026,
    yearTrend: 0.78,
  },
  {
    symbol: "MSFT",
    name: "Microsoft Corporation",
    exchange: "NASDAQ",
    market: "US",
    currency: "USD",
    sector: "Technology",
    price: 441.2,
    prevClose: 438.65,
    avgVolume: 21400000,
    marketCap: "$3.28T",
    marketCapUsdB: 3280,
    peRatio: 36.1,
    eps: 12.22,
    dividendYield: 0.72,
    beta: 0.94,
    volatility: 0.013,
    yearTrend: 0.18,
  },
  {
    symbol: "TSLA",
    name: "Tesla, Inc.",
    exchange: "NASDAQ",
    market: "US",
    currency: "USD",
    sector: "Automotive & EV",
    price: 356.9,
    prevClose: 365.4,
    avgVolume: 84500000,
    marketCap: "$1.14T",
    marketCapUsdB: 1140,
    peRatio: 92.4,
    eps: 3.86,
    dividendYield: 0,
    beta: 1.98,
    volatility: 0.031,
    yearTrend: 0.42,
  },
  {
    symbol: "AMZN",
    name: "Amazon.com, Inc.",
    exchange: "NASDAQ",
    market: "US",
    currency: "USD",
    sector: "Consumer & Retail",
    price: 219.65,
    prevClose: 215.8,
    avgVolume: 37600000,
    marketCap: "$2.31T",
    marketCapUsdB: 2310,
    peRatio: 43.8,
    eps: 5.01,
    dividendYield: 0,
    beta: 1.15,
    volatility: 0.017,
    yearTrend: 0.36,
  },
  {
    symbol: "GOOGL",
    name: "Alphabet Inc.",
    exchange: "NASDAQ",
    market: "US",
    currency: "USD",
    sector: "Technology",
    price: 184.3,
    prevClose: 186.1,
    avgVolume: 24900000,
    marketCap: "$2.27T",
    marketCapUsdB: 2270,
    peRatio: 24.3,
    eps: 7.58,
    dividendYield: 0.43,
    beta: 1.04,
    volatility: 0.016,
    yearTrend: 0.29,
  },
  {
    symbol: "JPM",
    name: "JPMorgan Chase & Co.",
    exchange: "NYSE",
    market: "US",
    currency: "USD",
    sector: "Financial Services",
    price: 246.15,
    prevClose: 243.4,
    avgVolume: 8900000,
    marketCap: "$692B",
    marketCapUsdB: 692,
    peRatio: 13.7,
    eps: 17.97,
    dividendYield: 2.03,
    beta: 1.07,
    volatility: 0.013,
    yearTrend: 0.39,
  },
  {
    symbol: "LLY",
    name: "Eli Lilly and Company",
    exchange: "NYSE",
    market: "US",
    currency: "USD",
    sector: "Healthcare & Pharma",
    price: 812.4,
    prevClose: 822.75,
    avgVolume: 3420000,
    marketCap: "$771B",
    marketCapUsdB: 771,
    peRatio: 79.5,
    eps: 10.22,
    dividendYield: 0.64,
    beta: 0.56,
    volatility: 0.018,
    yearTrend: 0.34,
  },
];

function generateBridgeSeries(
  startPrice: number,
  endPrice: number,
  count: number,
  volatility: number,
  avgBarVolume: number,
  seed: number,
  labels: string[],
  timestamps: string[]
): OhlcvBar[] {
  const rng = createRng(seed);
  const closes: number[] = new Array(count);
  closes[0] = startPrice;
  closes[count - 1] = endPrice;

  // Brownian bridge for smooth realistic curve anchored at start and end
  const raw: number[] = [0];
  for (let i = 1; i < count; i++) {
    const shock = (rng() - 0.5) * 2 * volatility * startPrice;
    raw.push(raw[i - 1] + shock);
  }
  const endOffset = raw[count - 1];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const bridge = raw[i] - t * endOffset;
    const base = startPrice + t * (endPrice - startPrice) + bridge;
    closes[i] = round2(Math.max(startPrice * 0.4, base));
  }
  closes[0] = round2(startPrice);
  closes[count - 1] = round2(endPrice);

  const bars: OhlcvBar[] = [];
  for (let i = 0; i < count; i++) {
    const prev = i === 0 ? startPrice * (1 + (rng() - 0.5) * volatility * 0.5) : closes[i - 1];
    const close = closes[i];
    const open = round2(prev + (rng() - 0.5) * volatility * 0.35 * close);
    const bodyMax = Math.max(open, close);
    const bodyMin = Math.min(open, close);
    const wickUp = rng() * volatility * 0.75 * close;
    const wickDown = rng() * volatility * 0.75 * close;
    const high = round2(bodyMax + wickUp);
    const low = round2(Math.max(0.01, bodyMin - wickDown));
    const volFactor = 0.65 + rng() * 0.9;
    const volume = Math.round(avgBarVolume * volFactor);

    bars.push({
      timestamp: timestamps[i],
      label: labels[i],
      open,
      high,
      low,
      close,
      volume,
    });
  }
  return bars;
}

function buildTimeframeLabels(tf: TimeframeKey, market: "IN" | "US"): {
  labels: string[];
  timestamps: string[];
} {
  const anchor = new Date("2026-12-07T15:30:00+05:30");

  if (tf === "1D") {
    const count = 26;
    const labels: string[] = [];
    const timestamps: string[] = [];
    const startMinutes = market === "IN" ? 9 * 60 + 15 : 9 * 60 + 30;
    for (let i = 0; i < count; i++) {
      const mins = startMinutes + i * 15;
      const hh = Math.floor(mins / 60);
      const mm = mins % 60;
      const label = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      labels.push(label);
      timestamps.push(`2026-12-07T${label}:00`);
    }
    return { labels, timestamps };
  }

  if (tf === "1W") {
    const count = 28;
    const labels: string[] = [];
    const timestamps: string[] = [];
    const days = ["Nov 30", "Dec 01", "Dec 02", "Dec 03", "Dec 04", "Dec 05", "Dec 07"];
    const slots = ["10:00", "12:00", "14:00", "15:30"];
    for (let i = 0; i < count; i++) {
      const d = days[Math.floor(i / 4)];
      const s = slots[i % 4];
      labels.push(`${d} ${s}`);
      timestamps.push(`${d} ${s}`);
    }
    return { labels, timestamps };
  }

  if (tf === "1M") {
    const count = 30;
    const labels: string[] = [];
    const timestamps: string[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(anchor.getTime() - i * 86400_000);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      labels.push(label);
      timestamps.push(iso);
    }
    return { labels, timestamps };
  }

  // 1Y: 52 weekly bars
  const count = 52;
  const labels: string[] = [];
  const timestamps: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(anchor.getTime() - i * 7 * 86400_000);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    labels.push(label);
    timestamps.push(iso);
  }
  return { labels, timestamps };
}

function buildStock(spec: StockSeedSpec): Stock {
  const d1Meta = buildTimeframeLabels("1D", spec.market);
  const w1Meta = buildTimeframeLabels("1W", spec.market);
  const m1Meta = buildTimeframeLabels("1M", spec.market);
  const y1Meta = buildTimeframeLabels("1Y", spec.market);

  const open1D = round2(spec.prevClose * (1 + ((hashSymbol(spec.symbol, 1) % 7) - 3) * 0.0015));
  const start1W = round2(spec.price / (1 + (spec.yearTrend * 0.08 + ((hashSymbol(spec.symbol, 2) % 9) - 4) * 0.005)));
  const start1M = round2(spec.price / (1 + (spec.yearTrend * 0.22 + ((hashSymbol(spec.symbol, 3) % 11) - 5) * 0.008)));
  const start1Y = round2(spec.price / (1 + spec.yearTrend));

  const h1D = generateBridgeSeries(
    open1D,
    spec.price,
    d1Meta.labels.length,
    spec.volatility * 0.38,
    Math.round(spec.avgVolume / 26),
    hashSymbol(spec.symbol, 11),
    d1Meta.labels,
    d1Meta.timestamps
  );
  const h1W = generateBridgeSeries(
    start1W,
    spec.price,
    w1Meta.labels.length,
    spec.volatility * 0.72,
    Math.round(spec.avgVolume / 4),
    hashSymbol(spec.symbol, 22),
    w1Meta.labels,
    w1Meta.timestamps
  );
  const h1M = generateBridgeSeries(
    start1M,
    spec.price,
    m1Meta.labels.length,
    spec.volatility * 1.05,
    spec.avgVolume,
    hashSymbol(spec.symbol, 33),
    m1Meta.labels,
    m1Meta.timestamps
  );
  const h1Y = generateBridgeSeries(
    start1Y,
    spec.price,
    y1Meta.labels.length,
    spec.volatility * 2.1,
    spec.avgVolume * 5,
    hashSymbol(spec.symbol, 44),
    y1Meta.labels,
    y1Meta.timestamps
  );

  const dayHigh = round2(Math.max(...h1D.map((b) => b.high)));
  const dayLow = round2(Math.min(...h1D.map((b) => b.low)));
  const high52W = round2(Math.max(dayHigh, ...h1Y.map((b) => b.high)));
  const low52W = round2(Math.min(dayLow, ...h1Y.map((b) => b.low)));
  const totalDayVol = h1D.reduce((sum, b) => sum + b.volume, 0);

  return {
    symbol: spec.symbol,
    name: spec.name,
    exchange: spec.exchange,
    market: spec.market,
    currency: spec.currency,
    sector: spec.sector,
    price: spec.price,
    prevClose: spec.prevClose,
    open: h1D[0].open,
    dayHigh,
    dayLow,
    high52W,
    low52W,
    volume: totalDayVol,
    avgVolume: spec.avgVolume,
    marketCap: spec.marketCap,
    marketCapUsdB: spec.marketCapUsdB,
    peRatio: spec.peRatio,
    eps: spec.eps,
    dividendYield: spec.dividendYield,
    beta: spec.beta,
    history: {
      "1D": h1D,
      "1W": h1W,
      "1M": h1M,
      "1Y": h1Y,
    },
  };
}

export function createSeedDatabase(): MarketDatabase {
  const now = new Date().toISOString();
  const usdToInr = 84.5;
  const stocks = STOCK_SPECS.map(buildStock);

  const indices: MarketIndex[] = [
    {
      id: "NIFTY50",
      name: "NIFTY 50",
      region: "IN",
      value: 24685.4,
      prevClose: 24512.85,
      change: 172.55,
      changePercent: 0.7,
    },
    {
      id: "SENSEX",
      name: "SENSEX",
      region: "IN",
      value: 81240.15,
      prevClose: 80698.3,
      change: 541.85,
      changePercent: 0.67,
    },
    {
      id: "SP500",
      name: "S&P 500",
      region: "US",
      value: 6042.85,
      prevClose: 6014.2,
      change: 28.65,
      changePercent: 0.48,
    },
    {
      id: "NASDAQ",
      name: "NASDAQ",
      region: "US",
      value: 19654.2,
      prevClose: 19518.9,
      change: 135.3,
      changePercent: 0.69,
    },
  ];

  // Seed realistic sample holdings alongside ₹10,00,000 virtual cash ready to deploy
  const holdings = [
    {
      symbol: "RELIANCE",
      quantity: 35,
      avgBuyPrice: 2810.0,
      avgBuyPriceInr: 2810.0,
    },
    {
      symbol: "TCS",
      quantity: 22,
      avgBuyPrice: 4045.0,
      avgBuyPriceInr: 4045.0,
    },
    {
      symbol: "HDFCBANK",
      quantity: 60,
      avgBuyPrice: 1712.5,
      avgBuyPriceInr: 1712.5,
    },
    {
      symbol: "NVDA",
      quantity: 12,
      avgBuyPrice: 131.5,
      avgBuyPriceInr: round2(131.5 * usdToInr),
    },
    {
      symbol: "AAPL",
      quantity: 6,
      avgBuyPrice: 229.0,
      avgBuyPriceInr: round2(229.0 * usdToInr),
    },
  ];

  const trades = [
    {
      id: "TRD-1001",
      symbol: "RELIANCE",
      name: "Reliance Industries Ltd.",
      exchange: "NSE" as const,
      market: "IN" as const,
      side: "BUY" as const,
      quantity: 35,
      price: 2810.0,
      currency: "INR" as const,
      fxRate: 1,
      totalInr: round2(35 * 2810.0),
      realizedPnlInr: null,
      timestamp: "2026-11-18T10:14:22.000Z",
    },
    {
      id: "TRD-1002",
      symbol: "TCS",
      name: "Tata Consultancy Services",
      exchange: "NSE" as const,
      market: "IN" as const,
      side: "BUY" as const,
      quantity: 22,
      price: 4045.0,
      currency: "INR" as const,
      fxRate: 1,
      totalInr: round2(22 * 4045.0),
      realizedPnlInr: null,
      timestamp: "2026-11-21T11:32:05.000Z",
    },
    {
      id: "TRD-1003",
      symbol: "INFY",
      name: "Infosys Ltd.",
      exchange: "NSE" as const,
      market: "IN" as const,
      side: "BUY" as const,
      quantity: 40,
      price: 1810.0,
      currency: "INR" as const,
      fxRate: 1,
      totalInr: round2(40 * 1810.0),
      realizedPnlInr: null,
      timestamp: "2026-11-24T09:48:11.000Z",
    },
    {
      id: "TRD-1004",
      symbol: "INFY",
      name: "Infosys Ltd.",
      exchange: "NSE" as const,
      market: "IN" as const,
      side: "SELL" as const,
      quantity: 40,
      price: 1898.5,
      currency: "INR" as const,
      fxRate: 1,
      totalInr: round2(40 * 1898.5),
      realizedPnlInr: round2(40 * (1898.5 - 1810.0)),
      timestamp: "2026-11-29T14:21:40.000Z",
    },
    {
      id: "TRD-1005",
      symbol: "HDFCBANK",
      name: "HDFC Bank Ltd.",
      exchange: "NSE" as const,
      market: "IN" as const,
      side: "BUY" as const,
      quantity: 60,
      price: 1712.5,
      currency: "INR" as const,
      fxRate: 1,
      totalInr: round2(60 * 1712.5),
      realizedPnlInr: null,
      timestamp: "2026-12-02T10:05:19.000Z",
    },
    {
      id: "TRD-1006",
      symbol: "NVDA",
      name: "NVIDIA Corporation",
      exchange: "NASDAQ" as const,
      market: "US" as const,
      side: "BUY" as const,
      quantity: 12,
      price: 131.5,
      currency: "USD" as const,
      fxRate: usdToInr,
      totalInr: round2(12 * 131.5 * usdToInr),
      realizedPnlInr: null,
      timestamp: "2026-12-03T15:40:00.000Z",
    },
    {
      id: "TRD-1007",
      symbol: "AAPL",
      name: "Apple Inc.",
      exchange: "NASDAQ" as const,
      market: "US" as const,
      side: "BUY" as const,
      quantity: 6,
      price: 229.0,
      currency: "USD" as const,
      fxRate: usdToInr,
      totalInr: round2(6 * 229.0 * usdToInr),
      realizedPnlInr: null,
      timestamp: "2026-12-05T16:12:30.000Z",
    },
  ];

  const alerts = [
    {
      id: "ALT-2001",
      symbol: "RELIANCE",
      condition: "ABOVE" as const,
      targetPrice: 2955.0,
      currency: "INR" as const,
      status: "ACTIVE" as const,
      createdAt: now,
      triggeredAt: null,
      triggeredPrice: null,
    },
    {
      id: "ALT-2002",
      symbol: "NVDA",
      condition: "ABOVE" as const,
      targetPrice: 143.25,
      currency: "USD" as const,
      status: "ACTIVE" as const,
      createdAt: now,
      triggeredAt: null,
      triggeredPrice: null,
    },
    {
      id: "ALT-2003",
      symbol: "TATAMOTORS",
      condition: "BELOW" as const,
      targetPrice: 838.0,
      currency: "INR" as const,
      status: "ACTIVE" as const,
      createdAt: now,
      triggeredAt: null,
      triggeredPrice: null,
    },
  ];

  return {
    version: 1,
    usdToInr,
    lastUpdated: now,
    cashBalanceInr: 1000000,
    initialCashInr: 1000000,
    realizedPnlInr: round2(40 * (1898.5 - 1810.0)),
    indices,
    stocks,
    watchlist: ["RELIANCE", "TCS", "HDFCBANK", "INFY", "AAPL", "NVDA", "TSLA"],
    holdings,
    trades,
    alerts,
  };
}

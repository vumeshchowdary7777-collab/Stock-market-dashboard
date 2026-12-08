import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { round2 } from "./format";
import { createSeedDatabase } from "./seed";
import {
  EnrichedHolding,
  MarketDatabase,
  OrderSide,
  PortfolioSummary,
  PriceAlert,
  Stock,
  TimeframeKey,
  Trade,
} from "./types";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const TMP_DATA_DIR = path.join(os.tmpdir(), "marketpulse-data");

function resolveDataDir(): string {
  if (process.env.VERCEL) {
    return TMP_DATA_DIR;
  }
  return LOCAL_DATA_DIR;
}

const globalForDb = globalThis as typeof globalThis & {
  __marketPulseMemoryDb?: MarketDatabase;
};

let lockQueue: Promise<void> = Promise.resolve();

export async function withDbLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const prev = lockQueue;
  let release!: () => void;
  lockQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

export function ensureDatabase(): MarketDatabase {
  const dir = resolveDataDir();
  const dbPath = path.join(dir, "market-db.json");

  try {
    if (!fs.existsSync(/*turbopackIgnore: true*/ dir)) {
      fs.mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
    }

    if (!fs.existsSync(/*turbopackIgnore: true*/ dbPath)) {
      const seed = globalForDb.__marketPulseMemoryDb ?? createSeedDatabase();
      writeDatabaseUnsafe(seed);
      return seed;
    }

    const raw = fs.readFileSync(/*turbopackIgnore: true*/ dbPath, "utf-8");
    if (!raw.trim()) {
      const seed = globalForDb.__marketPulseMemoryDb ?? createSeedDatabase();
      writeDatabaseUnsafe(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as MarketDatabase;
    if (!parsed || !Array.isArray(parsed.stocks) || parsed.stocks.length === 0) {
      const seed = globalForDb.__marketPulseMemoryDb ?? createSeedDatabase();
      writeDatabaseUnsafe(seed);
      return seed;
    }
    globalForDb.__marketPulseMemoryDb = parsed;
    return parsed;
  } catch {
    const seed = globalForDb.__marketPulseMemoryDb ?? createSeedDatabase();
    writeDatabaseUnsafe(seed);
    return seed;
  }
}

function writeDatabaseUnsafe(db: MarketDatabase): void {
  globalForDb.__marketPulseMemoryDb = db;
  const candidates = [resolveDataDir(), TMP_DATA_DIR];
  for (const dir of candidates) {
    try {
      if (!fs.existsSync(/*turbopackIgnore: true*/ dir)) {
        fs.mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
      }
      const dbPath = path.join(dir, "market-db.json");
      const tmpPath = `${dbPath}.tmp`;
      fs.writeFileSync(/*turbopackIgnore: true*/ tmpPath, JSON.stringify(db, null, 2), "utf-8");
      fs.renameSync(/*turbopackIgnore: true*/ tmpPath, /*turbopackIgnore: true*/ dbPath);
      return;
    } catch {
      // Try next writable directory (e.g., /tmp on serverless platforms)
    }
  }
}

export function saveDatabase(db: MarketDatabase): void {
  db.lastUpdated = new Date().toISOString();
  writeDatabaseUnsafe(db);
}

export function resetDatabase(): MarketDatabase {
  const seed = createSeedDatabase();
  writeDatabaseUnsafe(seed);
  return seed;
}

export function evaluateAlerts(db: MarketDatabase): PriceAlert[] {
  const stockMap = new Map<string, Stock>(db.stocks.map((s) => [s.symbol, s]));
  const triggered: PriceAlert[] = [];
  const now = new Date().toISOString();

  for (const alert of db.alerts) {
    if (alert.status !== "ACTIVE") continue;
    const stock = stockMap.get(alert.symbol);
    if (!stock) continue;

    const hit =
      (alert.condition === "ABOVE" && stock.price >= alert.targetPrice) ||
      (alert.condition === "BELOW" && stock.price <= alert.targetPrice);

    if (hit) {
      alert.status = "TRIGGERED";
      alert.triggeredAt = now;
      alert.triggeredPrice = stock.price;
      triggered.push({ ...alert });
    }
  }

  return triggered;
}

export function simulateMarketTick(db: MarketDatabase): {
  db: MarketDatabase;
  newlyTriggeredAlerts: PriceAlert[];
} {
  let inDeltaSum = 0;
  let inCount = 0;
  let usDeltaSum = 0;
  let usCount = 0;

  const timeframes: TimeframeKey[] = ["1D", "1W", "1M", "1Y"];

  for (const stock of db.stocks) {
    // Realistic mean-reverting micro-tick scaled by beta
    const drift = (stock.prevClose - stock.price) / stock.prevClose * 0.04;
    const stepScale = 0.0028 * Math.max(0.6, Math.min(1.8, stock.beta));
    const shock = (Math.random() - 0.495) * 2 * stepScale;
    const pctMove = drift + shock;

    const nextPrice = round2(Math.max(1, stock.price * (1 + pctMove)));
    stock.price = nextPrice;
    stock.dayHigh = round2(Math.max(stock.dayHigh, nextPrice));
    stock.dayLow = round2(Math.min(stock.dayLow, nextPrice));
    stock.high52W = round2(Math.max(stock.high52W, nextPrice));
    stock.low52W = round2(Math.min(stock.low52W, nextPrice));

    const volTick = Math.max(100, Math.round((stock.avgVolume / 400) * (0.5 + Math.random())));
    stock.volume += volTick;

    for (const tf of timeframes) {
      const bars = stock.history[tf];
      if (bars && bars.length > 0) {
        const last = bars[bars.length - 1];
        last.close = nextPrice;
        last.high = round2(Math.max(last.high, nextPrice));
        last.low = round2(Math.min(last.low, nextPrice));
        last.volume += volTick;
      }
    }

    if (stock.market === "IN") {
      inDeltaSum += pctMove;
      inCount += 1;
    } else {
      usDeltaSum += pctMove;
      usCount += 1;
    }
  }

  const avgInMove = inCount > 0 ? inDeltaSum / inCount : 0;
  const avgUsMove = usCount > 0 ? usDeltaSum / usCount : 0;

  for (const idx of db.indices) {
    const regionalBias = idx.region === "IN" ? avgInMove : avgUsMove;
    const noise = (Math.random() - 0.5) * 0.0008;
    const nextVal = round2(Math.max(100, idx.value * (1 + regionalBias * 0.65 + noise)));
    idx.value = nextVal;
    idx.change = round2(nextVal - idx.prevClose);
    idx.changePercent = round2((idx.change / idx.prevClose) * 100);
  }

  const newlyTriggeredAlerts = evaluateAlerts(db);
  saveDatabase(db);
  return { db, newlyTriggeredAlerts };
}

export function computePortfolioSummary(db: MarketDatabase): PortfolioSummary {
  const stockMap = new Map<string, Stock>(db.stocks.map((s) => [s.symbol, s]));
  let totalInvestedInr = 0;
  let totalCurrentValueInr = 0;

  const rawHoldings = db.holdings
    .filter((h) => h.quantity > 0)
    .map((h) => {
      const stock = stockMap.get(h.symbol);
      if (!stock) return null;
      const fx = stock.currency === "USD" ? db.usdToInr : 1;
      const currentPriceInr = round2(stock.price * fx);
      const investedInr = round2(h.quantity * h.avgBuyPriceInr);
      const currentValueInr = round2(h.quantity * currentPriceInr);
      const unrealizedPnlInr = round2(currentValueInr - investedInr);
      const unrealizedPnlPercent =
        investedInr > 0 ? round2((unrealizedPnlInr / investedInr) * 100) : 0;
      const dayChangePercent = round2(
        ((stock.price - stock.prevClose) / stock.prevClose) * 100
      );

      totalInvestedInr += investedInr;
      totalCurrentValueInr += currentValueInr;

      return {
        ...h,
        name: stock.name,
        exchange: stock.exchange,
        market: stock.market,
        currency: stock.currency,
        sector: stock.sector,
        currentPrice: stock.price,
        currentPriceInr,
        dayChangePercent,
        investedInr,
        currentValueInr,
        unrealizedPnlInr,
        unrealizedPnlPercent,
        allocationPercent: 0,
      };
    })
    .filter((item): item is EnrichedHolding => item !== null);

  const holdings = rawHoldings
    .map((h) => ({
      ...h,
      allocationPercent:
        totalCurrentValueInr > 0
          ? round2((h.currentValueInr / totalCurrentValueInr) * 100)
          : 0,
    }))
    .sort((a, b) => b.currentValueInr - a.currentValueInr);

  totalInvestedInr = round2(totalInvestedInr);
  totalCurrentValueInr = round2(totalCurrentValueInr);
  const unrealizedPnlInr = round2(totalCurrentValueInr - totalInvestedInr);
  const unrealizedPnlPercent =
    totalInvestedInr > 0 ? round2((unrealizedPnlInr / totalInvestedInr) * 100) : 0;
  const totalPortfolioValueInr = round2(db.cashBalanceInr + totalCurrentValueInr);

  return {
    cashBalanceInr: round2(db.cashBalanceInr),
    initialCashInr: round2(db.initialCashInr),
    usdToInr: db.usdToInr,
    totalInvestedInr,
    totalCurrentValueInr,
    totalPortfolioValueInr,
    unrealizedPnlInr,
    unrealizedPnlPercent,
    realizedPnlInr: round2(db.realizedPnlInr),
    holdings,
    trades: [...db.trades].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    ),
  };
}

export function executeOrder(
  db: MarketDatabase,
  params: { symbol: string; side: OrderSide; quantity: number }
): { trade: Trade; portfolio: PortfolioSummary } {
  const symbol = params.symbol.trim().toUpperCase();
  const quantity = Math.floor(Number(params.quantity));
  const side = params.side;

  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Order quantity must be a positive whole number.");
  }
  if (side !== "BUY" && side !== "SELL") {
    throw new Error("Order side must be BUY or SELL.");
  }

  const stock = db.stocks.find((s) => s.symbol === symbol);
  if (!stock) {
    throw new Error(`Ticker "${symbol}" was not found.`);
  }

  const fxRate = stock.currency === "USD" ? db.usdToInr : 1;
  const orderValueInr = round2(quantity * stock.price * fxRate);
  const existingIdx = db.holdings.findIndex((h) => h.symbol === symbol);
  const existing = existingIdx >= 0 ? db.holdings[existingIdx] : null;

  let tradeRealizedPnl: number | null = null;

  if (side === "BUY") {
    if (orderValueInr > db.cashBalanceInr) {
      throw new Error(
        `Insufficient virtual cash. Required ₹${orderValueInr.toLocaleString("en-IN")}, available ₹${db.cashBalanceInr.toLocaleString("en-IN")}.`
      );
    }

    db.cashBalanceInr = round2(db.cashBalanceInr - orderValueInr);

    if (existing) {
      const newQty = existing.quantity + quantity;
      const totalCostNative = existing.quantity * existing.avgBuyPrice + quantity * stock.price;
      const totalCostInr = existing.quantity * existing.avgBuyPriceInr + orderValueInr;
      existing.quantity = newQty;
      existing.avgBuyPrice = round2(totalCostNative / newQty);
      existing.avgBuyPriceInr = round2(totalCostInr / newQty);
    } else {
      db.holdings.push({
        symbol: stock.symbol,
        quantity,
        avgBuyPrice: stock.price,
        avgBuyPriceInr: round2(stock.price * fxRate),
      });
    }
  } else {
    if (!existing || existing.quantity < quantity) {
      const held = existing ? existing.quantity : 0;
      throw new Error(
        `Insufficient ${symbol} shares to sell. Requested ${quantity}, held ${held}.`
      );
    }

    const costBasisInr = round2(quantity * existing.avgBuyPriceInr);
    tradeRealizedPnl = round2(orderValueInr - costBasisInr);
    db.realizedPnlInr = round2(db.realizedPnlInr + tradeRealizedPnl);
    db.cashBalanceInr = round2(db.cashBalanceInr + orderValueInr);

    existing.quantity -= quantity;
    if (existing.quantity === 0) {
      db.holdings.splice(existingIdx, 1);
    }
  }

  const trade: Trade = {
    id: `TRD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
    symbol: stock.symbol,
    name: stock.name,
    exchange: stock.exchange,
    market: stock.market,
    side,
    quantity,
    price: stock.price,
    currency: stock.currency,
    fxRate,
    totalInr: orderValueInr,
    realizedPnlInr: tradeRealizedPnl,
    timestamp: new Date().toISOString(),
  };

  db.trades.unshift(trade);
  saveDatabase(db);

  return {
    trade,
    portfolio: computePortfolioSummary(db),
  };
}

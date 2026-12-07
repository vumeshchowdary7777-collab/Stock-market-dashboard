export type MarketRegion = "IN" | "US";
export type CurrencyCode = "INR" | "USD";
export type ExchangeCode = "NSE" | "BSE" | "NASDAQ" | "NYSE";
export type TimeframeKey = "1D" | "1W" | "1M" | "1Y";
export type OrderSide = "BUY" | "SELL";
export type AlertCondition = "ABOVE" | "BELOW";
export type AlertStatus = "ACTIVE" | "TRIGGERED";

export interface MarketIndex {
  id: string;
  name: string;
  region: MarketRegion;
  value: number;
  prevClose: number;
  change: number;
  changePercent: number;
}

export interface OhlcvBar {
  timestamp: string;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Stock {
  symbol: string;
  name: string;
  exchange: ExchangeCode;
  market: MarketRegion;
  currency: CurrencyCode;
  sector: string;
  price: number;
  prevClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  high52W: number;
  low52W: number;
  volume: number;
  avgVolume: number;
  marketCap: string;
  marketCapUsdB: number;
  peRatio: number;
  eps: number;
  dividendYield: number;
  beta: number;
  history: Record<TimeframeKey, OhlcvBar[]>;
}

export interface Holding {
  symbol: string;
  quantity: number;
  avgBuyPrice: number;
  avgBuyPriceInr: number;
}

export interface Trade {
  id: string;
  symbol: string;
  name: string;
  exchange: ExchangeCode;
  market: MarketRegion;
  side: OrderSide;
  quantity: number;
  price: number;
  currency: CurrencyCode;
  fxRate: number;
  totalInr: number;
  realizedPnlInr: number | null;
  timestamp: string;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: AlertCondition;
  targetPrice: number;
  currency: CurrencyCode;
  status: AlertStatus;
  createdAt: string;
  triggeredAt: string | null;
  triggeredPrice: number | null;
}

export interface MarketDatabase {
  version: number;
  usdToInr: number;
  lastUpdated: string;
  cashBalanceInr: number;
  initialCashInr: number;
  realizedPnlInr: number;
  indices: MarketIndex[];
  stocks: Stock[];
  watchlist: string[];
  holdings: Holding[];
  trades: Trade[];
  alerts: PriceAlert[];
}

export interface EnrichedHolding extends Holding {
  name: string;
  exchange: ExchangeCode;
  market: MarketRegion;
  currency: CurrencyCode;
  sector: string;
  currentPrice: number;
  currentPriceInr: number;
  dayChangePercent: number;
  investedInr: number;
  currentValueInr: number;
  unrealizedPnlInr: number;
  unrealizedPnlPercent: number;
  allocationPercent: number;
}

export interface PortfolioSummary {
  cashBalanceInr: number;
  initialCashInr: number;
  usdToInr: number;
  totalInvestedInr: number;
  totalCurrentValueInr: number;
  totalPortfolioValueInr: number;
  unrealizedPnlInr: number;
  unrealizedPnlPercent: number;
  realizedPnlInr: number;
  holdings: EnrichedHolding[];
  trades: Trade[];
}

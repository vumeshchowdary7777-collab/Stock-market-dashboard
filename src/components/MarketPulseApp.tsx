"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Briefcase,
  CandlestickChart,
  Star,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { formatCurrency, formatInr, formatSignedInr } from "@/lib/format";
import {
  AlertCondition,
  MarketIndex,
  OrderSide,
  PortfolioSummary,
  PriceAlert,
  Stock,
} from "@/lib/types";
import { MarketOverviewWidgets } from "./MarketOverviewWidgets";
import { PortfolioAnalytics } from "./PortfolioAnalytics";
import { StockDetailPanel } from "./StockDetailPanel";
import { TickerMarquee } from "./TickerMarquee";
import { ToastContainer, ToastMessage } from "./ToastContainer";
import { TradingDesk } from "./TradingDesk";
import { WatchlistAndAlerts } from "./WatchlistAndAlerts";

export function MarketPulseApp() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [indices, setIndices] = useState<MarketIndex[]>([]);
  const [sectors, setSectors] = useState<string[]>([]);
  const [usdToInr, setUsdToInr] = useState<number>(84.5);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioSummary | null>(null);

  const [selectedSymbol, setSelectedSymbol] = useState<string>("RELIANCE");
  const [activeView, setActiveView] = useState<"terminal" | "portfolio">("terminal");
  const [liveEnabled, setLiveEnabled] = useState<boolean>(true);
  const [isTicking, setIsTicking] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [marketFilter, setMarketFilter] = useState<"ALL" | "IN" | "US">("ALL");
  const [sectorFilter, setSectorFilter] = useState<string>("ALL");

  const [mobileDrawer, setMobileDrawer] = useState<"none" | "trade" | "watchlist">("none");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [alertDraftSignal, setAlertDraftSignal] = useState<{
    symbol: string;
    price: number;
    nonce: number;
  } | null>(null);

  const tickInFlight = useRef(false);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 5));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notifyTriggeredAlerts = useCallback(
    (triggered: PriceAlert[]) => {
      for (const a of triggered) {
        pushToast({
          type: "alert",
          symbol: a.symbol,
          title: `Price Alert Triggered: ${a.symbol}`,
          description: `${a.symbol} crossed ${
            a.condition === "ABOVE" ? "above" : "below"
          } ${formatCurrency(a.targetPrice, a.currency)} (Now ${formatCurrency(
            a.triggeredPrice ?? a.targetPrice,
            a.currency
          )}).`,
        });
      }
    },
    [pushToast]
  );

  const fetchPortfolio = useCallback(async () => {
    const res = await fetch("/api/portfolio", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (data.portfolio) setPortfolio(data.portfolio);
  }, []);

  const fetchAlerts = useCallback(async () => {
    const res = await fetch("/api/alerts", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data.alerts)) setAlerts(data.alerts);
  }, []);

  const loadInitialData = useCallback(async () => {
    try {
      const [stocksRes, portRes, watchRes, alertsRes] = await Promise.all([
        fetch("/api/stocks", { cache: "no-store" }),
        fetch("/api/portfolio", { cache: "no-store" }),
        fetch("/api/watchlist", { cache: "no-store" }),
        fetch("/api/alerts", { cache: "no-store" }),
      ]);

      if (stocksRes.ok) {
        const sData = await stocksRes.json();
        setStocks(sData.stocks ?? []);
        setIndices(sData.indices ?? []);
        setSectors(sData.sectors ?? []);
        if (sData.usdToInr) setUsdToInr(sData.usdToInr);
        if (sData.lastUpdated) setLastUpdated(sData.lastUpdated);
      }
      if (portRes.ok) {
        const pData = await portRes.json();
        setPortfolio(pData.portfolio ?? null);
      }
      if (watchRes.ok) {
        const wData = await watchRes.json();
        setWatchlist(wData.watchlist ?? []);
      }
      if (alertsRes.ok) {
        const aData = await alertsRes.json();
        setAlerts(aData.alerts ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const runMarketTick = useCallback(async () => {
    if (tickInFlight.current) return;
    tickInFlight.current = true;
    setIsTicking(true);
    try {
      const res = await fetch("/api/stocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "tick" }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.stocks)) setStocks(data.stocks);
      if (Array.isArray(data.indices)) setIndices(data.indices);
      if (data.lastUpdated) setLastUpdated(data.lastUpdated);

      await fetchPortfolio();

      if (Array.isArray(data.newlyTriggeredAlerts) && data.newlyTriggeredAlerts.length > 0) {
        notifyTriggeredAlerts(data.newlyTriggeredAlerts);
        await fetchAlerts();
      }
    } finally {
      tickInFlight.current = false;
      setIsTicking(false);
    }
  }, [fetchAlerts, fetchPortfolio, notifyTriggeredAlerts]);

  useEffect(() => {
    if (!liveEnabled) return;
    const timer = setInterval(() => {
      runMarketTick();
    }, 3000);
    return () => clearInterval(timer);
  }, [liveEnabled, runMarketTick]);

  const filteredStocks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stocks.filter((s) => {
      if (marketFilter !== "ALL" && s.market !== marketFilter) return false;
      if (sectorFilter !== "ALL" && s.sector !== sectorFilter) return false;
      if (q) {
        const hay = `${s.symbol} ${s.name} ${s.sector} ${s.exchange}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stocks, searchQuery, marketFilter, sectorFilter]);

  const selectedStock = useMemo(() => {
    return stocks.find((s) => s.symbol === selectedSymbol) ?? stocks[0] ?? null;
  }, [stocks, selectedSymbol]);

  const selectedHolding = useMemo(() => {
    if (!portfolio || !selectedStock) return undefined;
    return portfolio.holdings.find((h) => h.symbol === selectedStock.symbol);
  }, [portfolio, selectedStock]);

  const handleToggleWatchlist = async (symbol: string) => {
    const isAlready = watchlist.includes(symbol);
    const res = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ symbol, action: isAlready ? "remove" : "add" }),
    });
    if (res.ok) {
      const data = await res.json();
      setWatchlist(data.watchlist ?? []);
      pushToast({
        type: "success",
        title: isAlready ? "Removed from Watchlist" : "Added to Watchlist",
        description: `${symbol} ${
          isAlready ? "removed from" : "added to"
        } your custom watchlist.`,
      });
    }
  };

  const handleExecuteOrder = async (params: {
    symbol: string;
    side: OrderSide;
    quantity: number;
  }) => {
    const res = await fetch("/api/portfolio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({
        type: "error",
        title: "Order Rejected",
        description: data.error ?? "Unable to execute order.",
      });
      return;
    }

    setPortfolio(data.portfolio);
    const t = data.trade;
    pushToast({
      type: "success",
      symbol: t.symbol,
      title: `${t.side} Order Filled · ${t.symbol}`,
      description: `${t.side === "BUY" ? "Bought" : "Sold"} ${t.quantity} sh @ ${formatCurrency(
        t.price,
        t.currency
      )} (${formatInr(t.totalInr)}).`,
    });
  };

  const handleCreateAlert = async (params: {
    symbol: string;
    condition: AlertCondition;
    targetPrice: number;
  }) => {
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({
        type: "error",
        title: "Alert Error",
        description: data.error ?? "Could not create alert.",
      });
      return;
    }

    setAlerts(data.alerts ?? []);
    if (Array.isArray(data.newlyTriggeredAlerts) && data.newlyTriggeredAlerts.length > 0) {
      notifyTriggeredAlerts(data.newlyTriggeredAlerts);
    } else {
      pushToast({
        type: "success",
        title: "Price Alert Armed",
        description: `Alert set for ${params.symbol} ${
          params.condition === "ABOVE" ? "≥" : "≤"
        } ${params.targetPrice}.`,
      });
    }
  };

  const handleDeleteAlert = async (id: string) => {
    const res = await fetch(`/api/alerts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setAlerts(data.alerts ?? []);
    }
  };

  const handleResetAlert = async (id: string) => {
    const res = await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "reset" }),
    });
    if (res.ok) {
      const data = await res.json();
      setAlerts(data.alerts ?? []);
      pushToast({
        type: "success",
        title: "Alert Re-Armed",
        description: "Alert status reset to ACTIVE.",
      });
    }
  };

  const handleResetPortfolio = async () => {
    const res = await fetch("/api/portfolio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    });
    if (res.ok) {
      await loadInitialData();
      pushToast({
        type: "success",
        title: "Portfolio Reset",
        description: "Restored ₹10,00,000 virtual cash and seeded holdings.",
      });
    }
  };

  const handleQuickAlert = (stock: Stock) => {
    setAlertDraftSignal({ symbol: stock.symbol, price: stock.price, nonce: Date.now() });
    if (window.innerWidth < 1024) {
      setMobileDrawer("watchlist");
    }
  };

  const handleSelectStock = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActiveView("terminal");
  };

  if (loading || !selectedStock || !portfolio) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7fb]">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 shadow-xs flex items-center gap-3">
          <Activity className="w-5 h-5 text-blue-600 animate-pulse" />
          <div>
            <div className="text-sm font-bold text-slate-900">
              Initializing MarketPulse Terminal
            </div>
            <div className="text-xs text-slate-500">
              Seeding NSE/BSE &amp; US equities and virtual portfolio...
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalPnl = portfolio.unrealizedPnlInr + portfolio.realizedPnlInr;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7fb]">
      {/* Institutional Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shadow-xs">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900">
                  MarketPulse
                </span>
                <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  Terminal
                </span>
              </div>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setActiveView("terminal")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                activeView === "terminal"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CandlestickChart className="w-3.5 h-3.5" />
              <span>Market Terminal</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("portfolio")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                activeView === "portfolio"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Portfolio &amp; Ledger</span>
            </button>
          </nav>

          {/* Account Summary & Mobile Drawers */}
          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-4 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs tabular-nums">
              <div>
                <span className="text-slate-400 mr-1.5">Cash</span>
                <span className="font-bold text-slate-900">
                  {formatInr(portfolio.cashBalanceInr, true)}
                </span>
              </div>
              <div className="h-3.5 w-px bg-slate-200" />
              <div>
                <span className="text-slate-400 mr-1.5">Net P&amp;L</span>
                <span
                  className={`font-bold ${
                    totalPnl >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {formatSignedInr(totalPnl)}
                </span>
              </div>
            </div>

            {/* Mobile Drawer Buttons */}
            <button
              type="button"
              onClick={() => setMobileDrawer("trade")}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              Trade
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawer("watchlist")}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              Watch
            </button>
          </div>
        </div>
      </header>

      {/* Top Index Ticker Marquee */}
      <TickerMarquee
        indices={indices}
        usdToInr={usdToInr}
        liveEnabled={liveEnabled}
        lastUpdated={lastUpdated}
      />

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left / Main Area */}
          <div className="lg:col-span-8 space-y-5 min-w-0">
            {activeView === "terminal" ? (
              <>
                <StockDetailPanel
                  stock={selectedStock}
                  usdToInr={usdToInr}
                  inWatchlist={watchlist.includes(selectedStock.symbol)}
                  liveEnabled={liveEnabled}
                  isTicking={isTicking}
                  onToggleWatchlist={handleToggleWatchlist}
                  onToggleLive={() => setLiveEnabled((prev) => !prev)}
                  onManualTick={runMarketTick}
                  onQuickAlert={handleQuickAlert}
                />

                <MarketOverviewWidgets
                  allStocks={stocks}
                  filteredStocks={filteredStocks}
                  selectedSymbol={selectedStock.symbol}
                  watchlist={watchlist}
                  searchQuery={searchQuery}
                  marketFilter={marketFilter}
                  sectorFilter={sectorFilter}
                  sectors={sectors}
                  onSearchChange={setSearchQuery}
                  onMarketFilterChange={setMarketFilter}
                  onSectorFilterChange={setSectorFilter}
                  onSelectStock={setSelectedSymbol}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              </>
            ) : (
              <PortfolioAnalytics
                portfolio={portfolio}
                onSelectStock={handleSelectStock}
                onResetPortfolio={handleResetPortfolio}
              />
            )}
          </div>

          {/* Desktop Right Rail: Paper-Trading Desk + Watchlist & Alerts */}
          <aside className="hidden lg:block lg:col-span-4 space-y-5 sticky top-[76px]">
            <TradingDesk
              stock={selectedStock}
              cashBalanceInr={portfolio.cashBalanceInr}
              usdToInr={usdToInr}
              holding={selectedHolding}
              onExecuteOrder={handleExecuteOrder}
            />

            <WatchlistAndAlerts
              key={`desktop-${alertDraftSignal?.nonce ?? 0}`}
              stocks={stocks}
              watchlist={watchlist}
              alerts={alerts}
              selectedSymbol={selectedStock.symbol}
              alertDraftSignal={alertDraftSignal}
              onSelectStock={handleSelectStock}
              onAddWatchlist={(sym) => handleToggleWatchlist(sym)}
              onRemoveWatchlist={(sym) => handleToggleWatchlist(sym)}
              onCreateAlert={handleCreateAlert}
              onDeleteAlert={handleDeleteAlert}
              onResetAlert={handleResetAlert}
            />
          </aside>
        </div>
      </main>

      {/* Mobile Slide-Over Drawer for Trading Desk / Watchlist */}
      {mobileDrawer !== "none" && (
        <div className="fixed inset-0 z-40 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileDrawer("none")}
          />
          <div className="relative z-10 w-full max-w-md bg-[#f4f7fb] h-full overflow-y-auto p-4 shadow-2xl space-y-4">
            <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-slate-200">
              <span className="text-sm font-bold text-slate-900">
                {mobileDrawer === "trade"
                  ? "Paper-Trading Desk"
                  : "Watchlist & Price Alerts"}
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawer("none")}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {mobileDrawer === "trade" ? (
              <TradingDesk
                stock={selectedStock}
                cashBalanceInr={portfolio.cashBalanceInr}
                usdToInr={usdToInr}
                holding={selectedHolding}
                onExecuteOrder={handleExecuteOrder}
              />
            ) : (
              <WatchlistAndAlerts
                key={`mobile-${alertDraftSignal?.nonce ?? 0}`}
                stocks={stocks}
                watchlist={watchlist}
                alerts={alerts}
                selectedSymbol={selectedStock.symbol}
                alertDraftSignal={alertDraftSignal}
                onSelectStock={(sym) => {
                  handleSelectStock(sym);
                  setMobileDrawer("none");
                }}
                onAddWatchlist={(sym) => handleToggleWatchlist(sym)}
                onRemoveWatchlist={(sym) => handleToggleWatchlist(sym)}
                onCreateAlert={handleCreateAlert}
                onDeleteAlert={handleDeleteAlert}
                onResetAlert={handleResetAlert}
              />
            )}
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <ToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
        onSelectSymbol={handleSelectStock}
      />
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  BellRing,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { formatCurrency, formatPercent } from "@/lib/format";
import { AlertCondition, PriceAlert, Stock } from "@/lib/types";
import { Sparkline } from "./Sparkline";

interface WatchlistAndAlertsProps {
  stocks: Stock[];
  watchlist: string[];
  alerts: PriceAlert[];
  selectedSymbol: string;
  alertDraftSignal?: { symbol: string; price: number; nonce: number } | null;
  onSelectStock: (symbol: string) => void;
  onAddWatchlist: (symbol: string) => void;
  onRemoveWatchlist: (symbol: string) => void;
  onCreateAlert: (params: {
    symbol: string;
    condition: AlertCondition;
    targetPrice: number;
  }) => Promise<void>;
  onDeleteAlert: (id: string) => Promise<void>;
  onResetAlert: (id: string) => Promise<void>;
}

export function WatchlistAndAlerts({
  stocks,
  watchlist,
  alerts,
  selectedSymbol,
  alertDraftSignal,
  onSelectStock,
  onAddWatchlist,
  onRemoveWatchlist,
  onCreateAlert,
  onDeleteAlert,
  onResetAlert,
}: WatchlistAndAlertsProps) {
  const [tab, setTab] = useState<"watchlist" | "alerts">("watchlist");
  const [addTicker, setAddTicker] = useState<string>("");

  const [alertSymbol, setAlertSymbol] = useState<string>(selectedSymbol || "RELIANCE");
  const [condition, setCondition] = useState<AlertCondition>("ABOVE");
  const [targetPrice, setTargetPrice] = useState<string>("");
  const [creatingAlert, setCreatingAlert] = useState(false);

  const stockMap = new Map(stocks.map((s) => [s.symbol, s]));
  const watchedStocks = watchlist
    .map((sym) => stockMap.get(sym))
    .filter((s): s is Stock => Boolean(s));
  const unwatchedStocks = stocks.filter((s) => !watchlist.includes(s.symbol));

  useEffect(() => {
    if (alertDraftSignal) {
      setTab("alerts");
      setAlertSymbol(alertDraftSignal.symbol);
      setTargetPrice((alertDraftSignal.price * 1.01).toFixed(2));
    }
  }, [alertDraftSignal]);

  const handleAddWatch = (sym: string) => {
    if (!sym) return;
    onAddWatchlist(sym);
    setAddTicker("");
  };

  const handleAlertSymbolChange = (sym: string) => {
    setAlertSymbol(sym);
    const s = stockMap.get(sym);
    if (s) {
      setTargetPrice((s.price * (condition === "ABOVE" ? 1.01 : 0.99)).toFixed(2));
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericTarget = Number(targetPrice);
    if (!alertSymbol || !Number.isFinite(numericTarget) || numericTarget <= 0) {
      return;
    }
    setCreatingAlert(true);
    try {
      await onCreateAlert({
        symbol: alertSymbol,
        condition,
        targetPrice: numericTarget,
      });
      setTargetPrice("");
    } finally {
      setCreatingAlert(false);
    }
  };

  const activeAlertsCount = alerts.filter((a) => a.status === "ACTIVE").length;
  const triggeredAlertsCount = alerts.filter((a) => a.status === "TRIGGERED").length;

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Tabs */}
      <div className="p-2 border-b border-slate-100 bg-slate-50/70 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setTab("watchlist")}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            tab === "watchlist"
              ? "bg-white text-blue-700 shadow-xs border border-slate-200/60"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
          Watchlist ({watchedStocks.length})
        </button>

        <button
          type="button"
          onClick={() => setTab("alerts")}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            tab === "alerts"
              ? "bg-white text-blue-700 shadow-xs border border-slate-200/60"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Bell className="w-3.5 h-3.5 text-blue-600" />
          Price Alerts ({activeAlertsCount})
          {triggeredAlertsCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-800 font-bold">
              {triggeredAlertsCount}
            </span>
          )}
        </button>
      </div>

      {tab === "watchlist" ? (
        <div className="p-3.5 space-y-3">
          {/* Quick Add Dropdown */}
          {unwatchedStocks.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={addTicker}
                onChange={(e) => handleAddWatch(e.target.value)}
                className="flex-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                aria-label="Add ticker to watchlist"
              >
                <option value="">+ Add ticker to watchlist...</option>
                {unwatchedStocks.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol} ({s.exchange}) — {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Watchlist Items */}
          <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto pr-0.5">
            {watchedStocks.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Your watchlist is empty. Star any ticker to track it here.
              </div>
            ) : (
              watchedStocks.map((s) => {
                const diff = s.price - s.prevClose;
                const pct = (diff / s.prevClose) * 100;
                const isUp = diff >= 0;
                const isSelected = selectedSymbol === s.symbol;

                return (
                  <div
                    key={s.symbol}
                    onClick={() => onSelectStock(s.symbol)}
                    className={`py-2.5 px-2 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected ? "bg-blue-50/80" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        {s.symbol}
                        <span className="text-[10px] font-medium text-slate-400">
                          {s.exchange}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[105px]">
                        {s.name}
                      </div>
                    </div>

                    <Sparkline
                      bars={s.history["1D"]}
                      positive={isUp}
                      width={52}
                      height={20}
                    />

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="text-right tabular-nums">
                        <div className="text-xs font-bold text-slate-900">
                          {formatCurrency(s.price, s.currency)}
                        </div>
                        <div
                          className={`text-[10px] font-bold ${
                            isUp ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {formatPercent(pct)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveWatchlist(s.symbol);
                        }}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title={`Remove ${s.symbol} from watchlist`}
                        aria-label={`Remove ${s.symbol}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="p-3.5 space-y-3.5">
          {/* Create Alert Form */}
          <form
            onSubmit={handleCreateAlert}
            className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2.5"
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              New Price Alert
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={alertSymbol}
                onChange={(e) => handleAlertSymbolChange(e.target.value)}
                className="px-2 py-1.5 text-xs font-semibold rounded-md border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-blue-500"
                aria-label="Alert ticker"
              >
                {stocks.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol} ({formatCurrency(s.price, s.currency)})
                  </option>
                ))}
              </select>

              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as AlertCondition)}
                className="px-2 py-1.5 text-xs font-semibold rounded-md border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-blue-500"
                aria-label="Alert condition"
              >
                <option value="ABOVE">Crosses Above ≥</option>
                <option value="BELOW">Crosses Below ≤</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder={`Target (${stockMap.get(alertSymbol)?.currency ?? "INR"})`}
                className="flex-1 px-2.5 py-1.5 text-xs font-semibold tabular-nums rounded-md border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={creatingAlert}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Set
              </button>
            </div>
          </form>

          {/* Alerts List */}
          <div className="space-y-2 max-h-[280px] overflow-y-auto pr-0.5">
            {alerts.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No price alerts configured.
              </div>
            ) : (
              alerts.map((alert) => {
                const liveStock = stockMap.get(alert.symbol);
                const triggered = alert.status === "TRIGGERED";
                return (
                  <div
                    key={alert.id}
                    onClick={() => onSelectStock(alert.symbol)}
                    className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      triggered
                        ? "bg-amber-50/70 border-amber-200"
                        : "bg-white border-slate-200/80 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {triggered ? (
                          <BellRing className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        ) : (
                          <Bell className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        )}
                        <span className="text-xs font-bold text-slate-900">
                          {alert.symbol}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                            triggered
                              ? "bg-amber-200/70 text-amber-900"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {triggered ? "TRIGGERED" : "ACTIVE"}
                        </span>
                      </div>

                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {triggered && (
                          <button
                            type="button"
                            onClick={() => onResetAlert(alert.id)}
                            className="p-1 rounded hover:bg-amber-100 text-amber-700 cursor-pointer"
                            title="Re-arm alert"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteAlert(alert.id)}
                          className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Delete alert"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-slate-600">
                        {alert.condition === "ABOVE" ? "Above ≥" : "Below ≤"}{" "}
                        <strong className="text-slate-900">
                          {formatCurrency(alert.targetPrice, alert.currency)}
                        </strong>
                      </span>
                      {liveStock && (
                        <span className="text-slate-400">
                          Now {formatCurrency(liveStock.price, liveStock.currency)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </section>
  );
}

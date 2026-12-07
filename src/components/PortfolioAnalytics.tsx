"use client";

import React, { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  formatCurrency,
  formatInr,
  formatPercent,
  formatSignedInr,
} from "@/lib/format";
import { PortfolioSummary } from "@/lib/types";
import { AllocationDonut } from "./AllocationDonut";

interface PortfolioAnalyticsProps {
  portfolio: PortfolioSummary;
  onSelectStock: (symbol: string) => void;
  onResetPortfolio: () => Promise<void>;
}

export function PortfolioAnalytics({
  portfolio,
  onSelectStock,
  onResetPortfolio,
}: PortfolioAnalyticsProps) {
  const [sideFilter, setSideFilter] = useState<"ALL" | "BUY" | "SELL">("ALL");
  const [resetting, setResetting] = useState(false);

  const unrealUp = portfolio.unrealizedPnlInr >= 0;
  const realUp = portfolio.realizedPnlInr >= 0;

  const filteredTrades = portfolio.trades.filter((t) =>
    sideFilter === "ALL" ? true : t.side === sideFilter
  );

  const handleDownloadCsv = () => {
    window.location.href = "/api/portfolio?format=csv";
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetPortfolio();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Total Account Value
          </div>
          <div className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">
            {formatInr(portfolio.totalPortfolioValueInr)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            Cash: {formatInr(portfolio.cashBalanceInr, true)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Invested Capital
          </div>
          <div className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">
            {formatInr(portfolio.totalInvestedInr)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Across {portfolio.holdings.length} active positions
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Current Equity Value
          </div>
          <div className="mt-1.5 text-xl font-bold text-blue-700 tabular-nums">
            {formatInr(portfolio.totalCurrentValueInr)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            FX 1 USD = ₹{portfolio.usdToInr.toFixed(2)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Unrealized P&amp;L
          </div>
          <div
            className={`mt-1.5 text-xl font-bold tabular-nums flex items-center gap-1.5 ${
              unrealUp ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {unrealUp ? (
              <TrendingUp className="w-4 h-4 shrink-0" />
            ) : (
              <TrendingDown className="w-4 h-4 shrink-0" />
            )}
            {formatSignedInr(portfolio.unrealizedPnlInr)}
          </div>
          <div
            className={`mt-1 text-[11px] font-semibold tabular-nums ${
              unrealUp ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {formatPercent(portfolio.unrealizedPnlPercent)} open return
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Realized P&amp;L
          </div>
          <div
            className={`mt-1.5 text-xl font-bold tabular-nums ${
              realUp ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {formatSignedInr(portfolio.realizedPnlInr)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            From closed / trimmed trades
          </div>
        </div>
      </div>

      {/* Allocation Donut + Holdings Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5">
          <AllocationDonut
            holdings={portfolio.holdings}
            totalCurrentValueInr={portfolio.totalCurrentValueInr}
          />
        </div>

        <section className="xl:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Active Portfolio Holdings
              </h3>
              <p className="text-xs text-slate-500">
                Click any position to load it in the Trading Desk
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={resetting}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              title="Reset virtual portfolio & market seed to initial ₹10,00,000 state"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${resetting ? "animate-spin" : ""}`} />
              Reset Seed
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Holding</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Avg Cost</th>
                  <th className="py-2.5 px-3 text-right">LTP</th>
                  <th className="py-2.5 px-3 text-right">Value (INR)</th>
                  <th className="py-2.5 px-4 text-right">Unrealized P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {portfolio.holdings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No open positions yet. Execute a Market Buy in the Trading Desk.
                    </td>
                  </tr>
                ) : (
                  portfolio.holdings.map((h) => {
                    const isUp = h.unrealizedPnlInr >= 0;
                    return (
                      <tr
                        key={h.symbol}
                        onClick={() => onSelectStock(h.symbol)}
                        className="hover:bg-blue-50/50 transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            {h.symbol}
                            <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                              {h.exchange}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {h.allocationPercent.toFixed(1)}% weight
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-800 tabular-nums">
                          {h.quantity}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600 tabular-nums">
                          {formatCurrency(h.avgBuyPrice, h.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(h.currentPrice, h.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums">
                          {formatInr(h.currentValueInr)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums">
                          <div
                            className={`font-bold ${
                              isUp ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {formatSignedInr(h.unrealizedPnlInr)}
                          </div>
                          <div
                            className={`text-[11px] font-semibold ${
                              isUp ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {formatPercent(h.unrealizedPnlPercent)}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Trade Execution Ledger */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Trade Execution Ledger ({filteredTrades.length})
            </h3>
            <p className="text-xs text-slate-500">
              Persisted audit log of all paper-trading orders
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
              {(["ALL", "BUY", "SELL"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSideFilter(s)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    sideFilter === s
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  {s === "ALL" ? "All Orders" : s}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Order ID</th>
                <th className="py-2.5 px-3">Date &amp; Time</th>
                <th className="py-2.5 px-3">Ticker</th>
                <th className="py-2.5 px-3">Side</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Exec. Price</th>
                <th className="py-2.5 px-3 text-right">Total (INR)</th>
                <th className="py-2.5 px-4 text-right">Realized P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredTrades.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No trades found for this filter.
                  </td>
                </tr>
              ) : (
                filteredTrades.map((trade) => (
                  <tr
                    key={trade.id}
                    onClick={() => onSelectStock(trade.symbol)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">
                      {trade.id}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                      {new Date(trade.timestamp).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      {trade.symbol}{" "}
                      <span className="text-[10px] font-medium text-slate-400">
                        {trade.exchange}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                          trade.side === "BUY"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {trade.side === "BUY" ? (
                          <ArrowDownLeft className="w-3 h-3" />
                        ) : (
                          <ArrowUpRight className="w-3 h-3" />
                        )}
                        {trade.side}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-800 tabular-nums">
                      {trade.quantity}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700 tabular-nums">
                      {formatCurrency(trade.price, trade.currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums">
                      {formatInr(trade.totalInr)}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums">
                      {trade.realizedPnlInr === null ? (
                        <span className="text-slate-300">—</span>
                      ) : (
                        <span
                          className={`font-bold ${
                            trade.realizedPnlInr >= 0
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {formatSignedInr(trade.realizedPnlInr)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

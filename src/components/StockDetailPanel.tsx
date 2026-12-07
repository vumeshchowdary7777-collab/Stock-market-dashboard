"use client";

import React, { useState } from "react";
import {
  Activity,
  BarChart2,
  BellPlus,
  LineChart,
  RefreshCw,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  formatCurrency,
  formatPercent,
  formatVolume,
} from "@/lib/format";
import { Stock, TimeframeKey } from "@/lib/types";
import { PriceChart } from "./PriceChart";

interface StockDetailPanelProps {
  stock: Stock;
  usdToInr: number;
  inWatchlist: boolean;
  liveEnabled: boolean;
  isTicking: boolean;
  onToggleWatchlist: (symbol: string) => void;
  onToggleLive: () => void;
  onManualTick: () => void;
  onQuickAlert: (stock: Stock) => void;
}

const TIMEFRAMES: TimeframeKey[] = ["1D", "1W", "1M", "1Y"];

export function StockDetailPanel({
  stock,
  usdToInr,
  inWatchlist,
  liveEnabled,
  isTicking,
  onToggleWatchlist,
  onToggleLive,
  onManualTick,
  onQuickAlert,
}: StockDetailPanelProps) {
  const [timeframe, setTimeframe] = useState<TimeframeKey>("1D");
  const [chartType, setChartType] = useState<"area" | "candle">("area");

  const change = stock.price - stock.prevClose;
  const changePct = (change / stock.prevClose) * 100;
  const isUp = change >= 0;

  const bars = stock.history[timeframe] ?? stock.history["1D"];
  const range52W = stock.high52W - stock.low52W || 1;
  const pos52W = Math.max(
    0,
    Math.min(100, ((stock.price - stock.low52W) / range52W) * 100)
  );

  const rangeDay = stock.dayHigh - stock.dayLow || 1;
  const posDay = Math.max(
    0,
    Math.min(100, ((stock.price - stock.dayLow) / rangeDay) * 100)
  );

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Header Row */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {stock.symbol}
            </h2>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80">
              {stock.exchange}
            </span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              {stock.sector}
            </span>
          </div>
          <p className="text-sm text-slate-500 font-medium">{stock.name}</p>

          <div className="pt-1 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
              {formatCurrency(stock.price, stock.currency)}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-sm font-semibold tabular-nums px-2 py-0.5 rounded-md ${
                isUp
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {isUp ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {change >= 0 ? "+" : ""}
              {change.toFixed(2)} ({formatPercent(changePct)})
            </span>
            {stock.currency === "USD" && (
              <span className="text-xs text-slate-400 tabular-nums">
                ≈ ₹{(stock.price * usdToInr).toLocaleString("en-IN", { maximumFractionDigits: 2 })} INR
              </span>
            )}
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleLive}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              liveEnabled
                ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
            title="Toggle automatic simulated live market ticks"
          >
            <Activity className={`w-3.5 h-3.5 ${liveEnabled ? "animate-pulse" : ""}`} />
            <span>Live Market Tick</span>
            <span
              className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                liveEnabled ? "bg-blue-800/70 justify-end" : "bg-slate-200 justify-start"
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
            </span>
          </button>

          <button
            type="button"
            onClick={onManualTick}
            disabled={isTicking}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
            title="Simulate single market tick now"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTicking ? "animate-spin text-blue-600" : ""}`} />
            Tick
          </button>

          <button
            type="button"
            onClick={() => onToggleWatchlist(stock.symbol)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              inWatchlist
                ? "bg-amber-50 border-amber-200 text-amber-700"
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${inWatchlist ? "fill-amber-400 text-amber-500" : ""}`}
            />
            {inWatchlist ? "Watching" : "Watch"}
          </button>

          <button
            type="button"
            onClick={() => onQuickAlert(stock)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            title="Set price alert for this stock"
          >
            <BellPlus className="w-3.5 h-3.5 text-blue-600" />
            Alert
          </button>
        </div>
      </div>

      {/* Chart Toolbar */}
      <div className="px-4 sm:px-5 pt-3.5 pb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                timeframe === tf
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
          <button
            type="button"
            onClick={() => setChartType("area")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              chartType === "area"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LineChart className="w-3.5 h-3.5" />
            Area
          </button>
          <button
            type="button"
            onClick={() => setChartType("candle")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              chartType === "candle"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            Candles
          </button>
        </div>
      </div>

      {/* Chart Body */}
      <div className="px-4 sm:px-5 pb-4">
        <PriceChart
          bars={bars}
          currency={stock.currency}
          prevClose={stock.prevClose}
          timeframe={timeframe}
          chartType={chartType}
          isPositive={
            bars && bars.length > 1
              ? bars[bars.length - 1].close >= bars[0].open
              : isUp
          }
        />
      </div>

      {/* Key Fundamentals & Range Bars */}
      <div className="px-4 sm:px-5 py-4 bg-slate-50/70 border-t border-slate-100 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
            <div className="text-[11px] font-medium text-slate-400">Market Cap</div>
            <div className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
              {stock.marketCap}
            </div>
          </div>
          <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
            <div className="text-[11px] font-medium text-slate-400">P/E Ratio</div>
            <div className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
              {stock.peRatio.toFixed(1)}x
            </div>
          </div>
          <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
            <div className="text-[11px] font-medium text-slate-400">Volume (Day)</div>
            <div className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
              {formatVolume(stock.volume)}
            </div>
          </div>
          <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
            <div className="text-[11px] font-medium text-slate-400">Prev. Close</div>
            <div className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
              {formatCurrency(stock.prevClose, stock.currency)}
            </div>
          </div>
          <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
            <div className="text-[11px] font-medium text-slate-400">EPS (TTM)</div>
            <div className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
              {formatCurrency(stock.eps, stock.currency)}
            </div>
          </div>
          <div className="bg-white p-2.5 rounded-lg border border-slate-200/70">
            <div className="text-[11px] font-medium text-slate-400">Div Yield / Beta</div>
            <div className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
              {stock.dividendYield.toFixed(2)}% · {stock.beta.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Day & 52W Range Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white p-3 rounded-lg border border-slate-200/70">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-500 font-medium">Day&apos;s Range</span>
              <span className="text-slate-700 font-semibold tabular-nums">
                {formatCurrency(stock.dayLow, stock.currency)} —{" "}
                {formatCurrency(stock.dayHigh, stock.currency)}
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-slate-100 overflow-visible">
              <div
                className="h-full rounded-full bg-linear-to-r from-rose-400 via-slate-300 to-emerald-500"
                style={{ width: "100%" }}
              />
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-blue-700 border-2 border-white shadow"
                style={{ left: `${posDay}%` }}
              />
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200/70">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-500 font-medium">52-Week Range</span>
              <span className="text-slate-700 font-semibold tabular-nums">
                {formatCurrency(stock.low52W, stock.currency)} —{" "}
                {formatCurrency(stock.high52W, stock.currency)}
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-slate-100 overflow-visible">
              <div
                className="h-full rounded-full bg-linear-to-r from-blue-200 to-blue-600"
                style={{ width: "100%" }}
              />
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-slate-900 border-2 border-white shadow"
                style={{ left: `${pos52W}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useMemo } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Filter,
  Search,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { formatCurrency, formatPercent, formatVolume } from "@/lib/format";
import { Stock } from "@/lib/types";
import { Sparkline } from "./Sparkline";

interface MarketOverviewWidgetsProps {
  allStocks: Stock[];
  filteredStocks: Stock[];
  selectedSymbol: string;
  watchlist: string[];
  searchQuery: string;
  marketFilter: "ALL" | "IN" | "US";
  sectorFilter: string;
  sectors: string[];
  onSearchChange: (q: string) => void;
  onMarketFilterChange: (m: "ALL" | "IN" | "US") => void;
  onSectorFilterChange: (s: string) => void;
  onSelectStock: (symbol: string) => void;
  onToggleWatchlist: (symbol: string) => void;
}

export function MarketOverviewWidgets({
  allStocks,
  filteredStocks,
  selectedSymbol,
  watchlist,
  searchQuery,
  marketFilter,
  sectorFilter,
  sectors,
  onSearchChange,
  onMarketFilterChange,
  onSectorFilterChange,
  onSelectStock,
  onToggleWatchlist,
}: MarketOverviewWidgetsProps) {
  const { gainers, losers, sectorTiles } = useMemo(() => {
    const withPct = allStocks.map((s) => ({
      stock: s,
      pct: ((s.price - s.prevClose) / s.prevClose) * 100,
    }));

    const sortedDesc = [...withPct].sort((a, b) => b.pct - a.pct);
    const topGainers = sortedDesc.slice(0, 4);
    const topLosers = [...withPct].sort((a, b) => a.pct - b.pct).slice(0, 4);

    const bySector = new Map<
      string,
      { sumPct: number; count: number; totalCap: number; top: { symbol: string; pct: number } }
    >();

    for (const item of withPct) {
      const sec = item.stock.sector;
      const cur = bySector.get(sec);
      if (!cur) {
        bySector.set(sec, {
          sumPct: item.pct,
          count: 1,
          totalCap: item.stock.marketCapUsdB,
          top: { symbol: item.stock.symbol, pct: item.pct },
        });
      } else {
        cur.sumPct += item.pct;
        cur.count += 1;
        cur.totalCap += item.stock.marketCapUsdB;
        if (Math.abs(item.pct) > Math.abs(cur.top.pct)) {
          cur.top = { symbol: item.stock.symbol, pct: item.pct };
        }
      }
    }

    const tiles = Array.from(bySector.entries())
      .map(([name, info]) => ({
        name,
        avgPct: info.sumPct / info.count,
        count: info.count,
        totalCap: info.totalCap,
        topMover: info.top,
      }))
      .sort((a, b) => b.avgPct - a.avgPct);

    return {
      gainers: topGainers,
      losers: topLosers,
      sectorTiles: tiles,
    };
  }, [allStocks]);

  const watchSet = useMemo(() => new Set(watchlist), [watchlist]);

  const getHeatmapStyle = (avgPct: number, isActive: boolean) => {
    const ring = isActive ? "ring-2 ring-blue-600 ring-offset-1" : "";
    if (avgPct >= 1.2) {
      return `bg-emerald-600 text-white border-emerald-700 ${ring}`;
    }
    if (avgPct >= 0.25) {
      return `bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/80 ${ring}`;
    }
    if (avgPct >= 0) {
      return `bg-emerald-50/50 text-slate-800 border-emerald-200/70 hover:bg-emerald-50 ${ring}`;
    }
    if (avgPct <= -1.2) {
      return `bg-rose-600 text-white border-rose-700 ${ring}`;
    }
    return `bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100/80 ${ring}`;
  };

  return (
    <div className="space-y-5">
      {/* Sector Heatmap & Gainers/Losers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sector Heatmap */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200/90 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Sector Heatmap</h3>
              <p className="text-xs text-slate-500">
                Click a sector to filter equities below
              </p>
            </div>
            {sectorFilter !== "ALL" && (
              <button
                type="button"
                onClick={() => onSectorFilterChange("ALL")}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                Clear filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {sectorTiles.map((tile) => {
              const isSelected = sectorFilter === tile.name;
              const strong = Math.abs(tile.avgPct) >= 1.2;
              return (
                <button
                  key={tile.name}
                  type="button"
                  onClick={() =>
                    onSectorFilterChange(isSelected ? "ALL" : tile.name)
                  }
                  className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${getHeatmapStyle(
                    tile.avgPct,
                    isSelected
                  )}`}
                >
                  <div className="text-[11px] font-semibold leading-tight line-clamp-1">
                    {tile.name}
                  </div>
                  <div className="mt-1.5 text-base font-bold tabular-nums">
                    {formatPercent(tile.avgPct)}
                  </div>
                  <div
                    className={`mt-1 text-[10px] flex items-center justify-between ${
                      strong ? "text-white/85" : "text-slate-500"
                    }`}
                  >
                    <span>{tile.count} stocks</span>
                    <span className="font-semibold tabular-nums">
                      {tile.topMover.symbol} {formatPercent(tile.topMover.pct)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Top Gainers / Losers Leaderboard */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200/90 shadow-xs p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Market Movers Leaderboard
              </h3>
              <p className="text-xs text-slate-500">
                Intraday leaders &amp; laggards across NSE &amp; US
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Gainers */}
            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/30 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 mb-2 px-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Top Gainers
              </div>
              <div className="space-y-1.5">
                {gainers.map(({ stock, pct }) => (
                  <button
                    key={stock.symbol}
                    type="button"
                    onClick={() => onSelectStock(stock.symbol)}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-left transition-colors cursor-pointer ${
                      selectedSymbol === stock.symbol
                        ? "bg-white shadow-xs ring-1 ring-blue-500/40"
                        : "hover:bg-white/90"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        {stock.symbol}
                        <span className="text-[10px] font-medium text-slate-400">
                          {stock.exchange}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[110px]">
                        {stock.name}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-xs font-semibold text-slate-900">
                        {formatCurrency(stock.price, stock.currency)}
                      </div>
                      <div className="inline-flex items-center text-[11px] font-bold text-emerald-600">
                        <ArrowUpRight className="w-3 h-3" />
                        {formatPercent(pct)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Losers */}
            <div className="rounded-lg border border-rose-200/70 bg-rose-50/30 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 mb-2 px-1">
                <TrendingDown className="w-3.5 h-3.5" />
                Top Losers
              </div>
              <div className="space-y-1.5">
                {losers.map(({ stock, pct }) => (
                  <button
                    key={stock.symbol}
                    type="button"
                    onClick={() => onSelectStock(stock.symbol)}
                    className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-left transition-colors cursor-pointer ${
                      selectedSymbol === stock.symbol
                        ? "bg-white shadow-xs ring-1 ring-blue-500/40"
                        : "hover:bg-white/90"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        {stock.symbol}
                        <span className="text-[10px] font-medium text-slate-400">
                          {stock.exchange}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[110px]">
                        {stock.name}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-xs font-semibold text-slate-900">
                        {formatCurrency(stock.price, stock.currency)}
                      </div>
                      <div className="inline-flex items-center text-[11px] font-bold text-rose-600">
                        <ArrowDownRight className="w-3 h-3" />
                        {formatPercent(pct)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Market Screener Table */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Equities Universe ({filteredStocks.length})
            </h3>
            <p className="text-xs text-slate-500">
              Live simulated NSE/BSE &amp; NASDAQ/NYSE orderbook quotes
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search symbol or company..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-48 sm:w-56"
              />
            </div>

            {/* Market Pills */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
              {(["ALL", "IN", "US"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onMarketFilterChange(m)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    marketFilter === m
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {m === "ALL" ? "All Markets" : m === "IN" ? "India (NSE/BSE)" : "US Equities"}
                </button>
              ))}
            </div>

            {/* Sector Select */}
            <div className="relative inline-flex items-center">
              <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <select
                value={sectorFilter}
                onChange={(e) => onSectorFilterChange(e.target.value)}
                className="pl-7 pr-6 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                aria-label="Filter by sector"
              >
                <option value="ALL">All Sectors</option>
                {sectors.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Ticker</th>
                <th className="py-2.5 px-3 hidden sm:table-cell">Sector</th>
                <th className="py-2.5 px-3 text-right">Last Price</th>
                <th className="py-2.5 px-3 text-right">Day Change</th>
                <th className="py-2.5 px-3 hidden md:table-cell text-center">1D Trend</th>
                <th className="py-2.5 px-3 text-right hidden lg:table-cell">Volume</th>
                <th className="py-2.5 px-3 text-right hidden lg:table-cell">Mkt Cap</th>
                <th className="py-2.5 px-3 text-right hidden xl:table-cell">P/E</th>
                <th className="py-2.5 px-4 text-right">Watch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredStocks.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No equities match your current search or sector filter.
                  </td>
                </tr>
              ) : (
                filteredStocks.map((stock) => {
                  const diff = stock.price - stock.prevClose;
                  const pct = (diff / stock.prevClose) * 100;
                  const isUp = diff >= 0;
                  const isSelected = selectedSymbol === stock.symbol;
                  const watched = watchSet.has(stock.symbol);

                  return (
                    <tr
                      key={stock.symbol}
                      onClick={() => onSelectStock(stock.symbol)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-blue-50/70 hover:bg-blue-50"
                          : "hover:bg-slate-50/90"
                      }`}
                    >
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-1.5 h-6 rounded-full ${
                              isSelected ? "bg-blue-600" : "bg-transparent"
                            }`}
                          />
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              {stock.symbol}
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                                {stock.exchange}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[165px]">
                              {stock.name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 hidden sm:table-cell text-slate-600">
                        {stock.sector}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(stock.price, stock.currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center gap-0.5 font-semibold px-1.5 py-0.5 rounded ${
                            isUp
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {formatPercent(pct)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 hidden md:table-cell">
                        <div className="flex justify-center">
                          <Sparkline bars={stock.history["1D"]} positive={isUp} />
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600 tabular-nums hidden lg:table-cell">
                        {formatVolume(stock.volume)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 font-medium tabular-nums hidden lg:table-cell">
                        {stock.marketCap}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600 tabular-nums hidden xl:table-cell">
                        {stock.peRatio.toFixed(1)}
                      </td>
                      <td
                        className="py-2.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleWatchlist(stock.symbol)}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-400 hover:text-amber-500 transition-colors cursor-pointer"
                          title={watched ? "Remove from watchlist" : "Add to watchlist"}
                          aria-label={`Toggle ${stock.symbol} watchlist`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              watched ? "fill-amber-400 text-amber-500" : ""
                            }`}
                          />
                        </button>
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
  );
}

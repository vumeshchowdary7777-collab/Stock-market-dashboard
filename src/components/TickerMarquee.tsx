"use client";

import React from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { formatIndexValue, formatPercent } from "@/lib/format";
import { MarketIndex } from "@/lib/types";

interface TickerMarqueeProps {
  indices: MarketIndex[];
  usdToInr: number;
  liveEnabled: boolean;
  lastUpdated: string;
}

export function TickerMarquee({
  indices,
  usdToInr,
  liveEnabled,
  lastUpdated,
}: TickerMarqueeProps) {
  return (
    <div className="bg-white border-b border-slate-200/90">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-0.5 flex-1">
          {indices.map((idx) => {
            const isUp = idx.change >= 0;
            return (
              <div
                key={idx.id}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-50/90 border border-slate-200/70 shrink-0"
              >
                <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                  {idx.region}
                </span>
                <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
                  {idx.name}
                </span>
                <span className="text-xs font-semibold text-slate-900 tabular-nums">
                  {formatIndexValue(idx.value)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded ${
                    isUp
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {isUp ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {idx.change >= 0 ? "+" : ""}
                  {idx.change.toFixed(2)} ({formatPercent(idx.changePercent)})
                </span>
              </div>
            );
          })}
        </div>

        <div className="hidden lg:flex items-center gap-3 text-xs text-slate-500 shrink-0">
          <div className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200/70 tabular-nums">
            <span className="text-slate-400 mr-1.5">USD/INR</span>
            <span className="font-semibold text-slate-700">₹{usdToInr.toFixed(2)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                liveEnabled ? "bg-emerald-500 animate-pulse" : "bg-slate-300"
              }`}
            />
            <span className="text-[11px] font-medium text-slate-600">
              {liveEnabled ? "Live Feed" : "Feed Paused"}
            </span>
            {lastUpdated && (
              <span className="text-[11px] text-slate-400 tabular-nums">
                · {new Date(lastUpdated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

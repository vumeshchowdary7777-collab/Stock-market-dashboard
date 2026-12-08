"use client";

import React, { useMemo, useState } from "react";
import { formatInr } from "@/lib/format";
import { EnrichedHolding } from "@/lib/types";

interface AllocationDonutProps {
  holdings: EnrichedHolding[];
  totalCurrentValueInr: number;
}

const PALETTE = [
  "#1d4ed8", // Royal Blue
  "#0ea5e9", // Sky Blue
  "#10b981", // Emerald
  "#6366f1", // Indigo
  "#f59e0b", // Amber
  "#ec4899", // Pink
  "#14b8a6", // Teal
  "#64748b", // Slate
];

export function AllocationDonut({
  holdings,
  totalCurrentValueInr,
}: AllocationDonutProps) {
  const [groupBy, setGroupBy] = useState<"holding" | "sector">("holding");
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const slices = useMemo(() => {
    if (holdings.length === 0 || totalCurrentValueInr <= 0) return [];

    const raw =
      groupBy === "holding"
        ? holdings.map((h, i) => ({
            key: h.symbol,
            label: h.symbol,
            sublabel: h.exchange,
            valueInr: h.currentValueInr,
            percent: (h.currentValueInr / totalCurrentValueInr) * 100,
            color: PALETTE[i % PALETTE.length],
          }))
        : (() => {
            const bySector = new Map<string, number>();
            for (const h of holdings) {
              bySector.set(
                h.sector,
                (bySector.get(h.sector) ?? 0) + h.currentValueInr
              );
            }
            return Array.from(bySector.entries())
              .sort((a, b) => b[1] - a[1])
              .map(([sector, val], i) => ({
                key: sector,
                label: sector,
                sublabel: "Sector",
                valueInr: val,
                percent: (val / totalCurrentValueInr) * 100,
                color: PALETTE[i % PALETTE.length],
              }));
          })();

    let offset = 0;
    return raw.map((item) => {
      const startPercent = offset;
      offset += item.percent;
      return { ...item, startPercent };
    });
  }, [holdings, totalCurrentValueInr, groupBy]);

  const size = 190;
  const center = size / 2;
  const radius = 68;
  const circumference = 2 * Math.PI * radius;

  const activeSlice = slices.find((s) => s.key === hoveredKey) ?? null;

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Asset Allocation</h3>
          <p className="text-xs text-slate-500">Mark-to-market equity weight</p>
        </div>

        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
          <button
            type="button"
            onClick={() => setGroupBy("holding")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
              groupBy === "holding"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600"
            }`}
          >
            Holding
          </button>
          <button
            type="button"
            onClick={() => setGroupBy("sector")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
              groupBy === "sector"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600"
            }`}
          >
            Sector
          </button>
        </div>
      </div>

      {slices.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-10 text-xs text-slate-400">
          No active equity holdings to chart.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="22"
              />
              {slices.map((slice) => {
                const dashLen = (slice.percent / 100) * circumference;
                const dashOffset = -(slice.startPercent / 100) * circumference;
                const isHovered = hoveredKey === slice.key;

                return (
                  <circle
                    key={slice.key}
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isHovered ? 26 : 22}
                    strokeDasharray={`${dashLen} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    transform={`rotate(-90 ${center} ${center})`}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredKey(slice.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                  />
                );
              })}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate max-w-[100px]">
                {activeSlice ? activeSlice.label : "Equities"}
              </span>
              <span className="text-xs font-bold text-slate-900 tabular-nums mt-0.5">
                {activeSlice
                  ? `${activeSlice.percent.toFixed(1)}%`
                  : formatInr(totalCurrentValueInr, true)}
              </span>
              {activeSlice && (
                <span className="text-[10px] text-slate-500 tabular-nums">
                  {formatInr(activeSlice.valueInr, true)}
                </span>
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="w-full space-y-1.5 max-h-[190px] overflow-y-auto pr-1">
            {slices.map((slice) => (
              <div
                key={slice.key}
                onMouseEnter={() => setHoveredKey(slice.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`flex items-center justify-between px-2 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                  hoveredKey === slice.key ? "bg-slate-100" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="font-semibold text-slate-800 truncate">
                    {slice.label}
                  </span>
                </div>
                <div className="text-right tabular-nums shrink-0 ml-2">
                  <span className="font-bold text-slate-900 mr-2">
                    {slice.percent.toFixed(1)}%
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {formatInr(slice.valueInr, true)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useMemo, useRef, useState } from "react";
import { formatCurrency, formatVolume } from "@/lib/format";
import { CurrencyCode, OhlcvBar, TimeframeKey } from "@/lib/types";

interface PriceChartProps {
  bars: OhlcvBar[];
  currency: CurrencyCode;
  prevClose: number;
  timeframe: TimeframeKey;
  chartType: "area" | "candle";
  isPositive: boolean;
}

export function PriceChart({
  bars,
  currency,
  prevClose,
  timeframe,
  chartType,
  isPositive,
}: PriceChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 310;
  const padLeft = 10;
  const padRight = 64;
  const padTop = 18;
  const priceHeight = 216;
  const volTop = 248;
  const volHeight = 36;
  const plotWidth = width - padLeft - padRight;

  const stats = useMemo(() => {
    if (!bars || bars.length === 0) {
      return {
        minPrice: 0,
        maxPrice: 100,
        maxVol: 1,
        yTicks: [0, 25, 50, 75, 100],
      };
    }

    let minP = Infinity;
    let maxP = -Infinity;
    let maxV = 1;

    for (const b of bars) {
      if (b.low < minP) minP = b.low;
      if (b.high > maxP) maxP = b.high;
      if (b.volume > maxV) maxV = b.volume;
    }

    if (timeframe === "1D") {
      minP = Math.min(minP, prevClose);
      maxP = Math.max(maxP, prevClose);
    }

    const span = maxP - minP || maxP * 0.02 || 1;
    const minPrice = minP - span * 0.08;
    const maxPrice = maxP + span * 0.08;

    const yTicks: number[] = [];
    for (let i = 0; i <= 4; i++) {
      yTicks.push(minPrice + ((maxPrice - minPrice) * i) / 4);
    }

    return { minPrice, maxPrice, maxVol: maxV, yTicks };
  }, [bars, prevClose, timeframe]);

  if (!bars || bars.length === 0) {
    return (
      <div className="h-[310px] flex items-center justify-center text-sm text-slate-400">
        No OHLCV data available for this timeframe.
      </div>
    );
  }

  const xForIndex = (i: number) => {
    if (bars.length === 1) return padLeft + plotWidth / 2;
    return padLeft + (i / (bars.length - 1)) * plotWidth;
  };

  const yForPrice = (p: number) => {
    const ratio = (p - stats.minPrice) / (stats.maxPrice - stats.minPrice || 1);
    return padTop + priceHeight - ratio * priceHeight;
  };

  const activeBar =
    hoverIdx !== null && bars[hoverIdx] ? bars[hoverIdx] : bars[bars.length - 1];

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg || bars.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(padLeft, Math.min(padLeft + plotWidth, relX));
    const ratio = (clamped - padLeft) / plotWidth;
    const idx = Math.round(ratio * (bars.length - 1));
    setHoverIdx(Math.max(0, Math.min(bars.length - 1, idx)));
  };

  const lineColor =
    chartType === "area"
      ? isPositive
        ? "#059669"
        : "#dc2626"
      : "#1d4ed8";

  const areaPoints = bars
    .map((b, i) => `${xForIndex(i).toFixed(2)},${yForPrice(b.close).toFixed(2)}`)
    .join(" ");

  const firstX = xForIndex(0).toFixed(2);
  const lastX = xForIndex(bars.length - 1).toFixed(2);
  const baseLineY = (padTop + priceHeight).toFixed(2);
  const areaPolygon = `${firstX},${baseLineY} ${areaPoints} ${lastX},${baseLineY}`;

  const candleWidth = Math.max(
    3,
    Math.min(13, (plotWidth / Math.max(bars.length, 1)) * 0.62)
  );

  const prevCloseY = yForPrice(prevClose);
  const showPrevClose =
    timeframe === "1D" &&
    prevCloseY >= padTop &&
    prevCloseY <= padTop + priceHeight;

  const xLabelIndices = [
    0,
    Math.floor((bars.length - 1) * 0.25),
    Math.floor((bars.length - 1) * 0.5),
    Math.floor((bars.length - 1) * 0.75),
    bars.length - 1,
  ];

  const uniqueXIndices = Array.from(new Set(xLabelIndices));
  const gradientId = `area-grad-${isPositive ? "up" : "down"}`;

  return (
    <div className="w-full select-none">
      {/* OHLCV Inspector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs">
        <div className="flex items-center gap-2 text-slate-500">
          <span className="font-semibold text-slate-700">{activeBar.label}</span>
          <span className="text-[11px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-500">
            {hoverIdx !== null ? "Inspecting" : "Latest Bar"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums text-[11px]">
          <span>
            <span className="text-slate-400 mr-1">O</span>
            <span className="font-semibold text-slate-800">
              {formatCurrency(activeBar.open, currency)}
            </span>
          </span>
          <span>
            <span className="text-slate-400 mr-1">H</span>
            <span className="font-semibold text-emerald-700">
              {formatCurrency(activeBar.high, currency)}
            </span>
          </span>
          <span>
            <span className="text-slate-400 mr-1">L</span>
            <span className="font-semibold text-rose-700">
              {formatCurrency(activeBar.low, currency)}
            </span>
          </span>
          <span>
            <span className="text-slate-400 mr-1">C</span>
            <span className="font-semibold text-slate-900">
              {formatCurrency(activeBar.close, currency)}
            </span>
          </span>
          <span>
            <span className="text-slate-400 mr-1">Vol</span>
            <span className="font-semibold text-blue-700">
              {formatVolume(activeBar.volume)}
            </span>
          </span>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto touch-none cursor-crosshair"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isPositive ? "#10b981" : "#ef4444"}
                stopOpacity="0.24"
              />
              <stop
                offset="100%"
                stopColor={isPositive ? "#10b981" : "#ef4444"}
                stopOpacity="0.01"
              />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Right Y-Axis Labels */}
          {stats.yTicks.map((tick, i) => {
            const y = yForPrice(tick);
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={padLeft + plotWidth}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padLeft + plotWidth + 8}
                  y={y + 3.5}
                  fontSize="10"
                  fill="#64748b"
                  className="tabular-nums font-mono"
                >
                  {currency === "INR" ? `₹${tick.toFixed(0)}` : `$${tick.toFixed(1)}`}
                </text>
              </g>
            );
          })}

          {/* Previous Close Dotted Line */}
          {showPrevClose && (
            <g>
              <line
                x1={padLeft}
                y1={prevCloseY}
                x2={padLeft + plotWidth}
                y2={prevCloseY}
                stroke="#2563eb"
                strokeOpacity="0.45"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />
              <rect
                x={padLeft + plotWidth + 4}
                y={prevCloseY - 8}
                width={56}
                height={16}
                rx={3}
                fill="#eff6ff"
                stroke="#bfdbfe"
              />
              <text
                x={padLeft + plotWidth + 8}
                y={prevCloseY + 3}
                fontSize="9.5"
                fontWeight="600"
                fill="#1d4ed8"
                className="tabular-nums font-mono"
              >
                {currency === "INR" ? `₹${prevClose.toFixed(0)}` : `$${prevClose.toFixed(1)}`}
              </text>
            </g>
          )}

          {/* Volume Histogram */}
          {bars.map((b, i) => {
            const cx = xForIndex(i);
            const vh = Math.max(2, (b.volume / stats.maxVol) * volHeight);
            const isUp = b.close >= b.open;
            const barW = Math.max(2, Math.min(9, (plotWidth / bars.length) * 0.55));
            return (
              <rect
                key={`v-${i}`}
                x={cx - barW / 2}
                y={volTop + volHeight - vh}
                width={barW}
                height={vh}
                rx={1}
                fill={isUp ? "#10b981" : "#f43f5e"}
                fillOpacity={hoverIdx === i ? 0.8 : 0.28}
              />
            );
          })}

          {/* Area or Candlestick Series */}
          {chartType === "area" ? (
            <>
              <polygon points={areaPolygon} fill={`url(#${gradientId})`} />
              <polyline
                fill="none"
                stroke={lineColor}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={areaPoints}
              />
              {/* Pulsing latest dot */}
              <circle
                cx={xForIndex(bars.length - 1)}
                cy={yForPrice(bars[bars.length - 1].close)}
                r="4"
                fill={lineColor}
                stroke="#ffffff"
                strokeWidth="2"
              />
            </>
          ) : (
            bars.map((b, i) => {
              const cx = xForIndex(i);
              const isUp = b.close >= b.open;
              const color = isUp ? "#059669" : "#dc2626";
              const yHigh = yForPrice(b.high);
              const yLow = yForPrice(b.low);
              const yOpen = yForPrice(b.open);
              const yClose = yForPrice(b.close);
              const bodyTop = Math.min(yOpen, yClose);
              const bodyH = Math.max(2, Math.abs(yOpen - yClose));

              return (
                <g key={`c-${i}`}>
                  <line
                    x1={cx}
                    y1={yHigh}
                    x2={cx}
                    y2={yLow}
                    stroke={color}
                    strokeWidth="1.4"
                  />
                  <rect
                    x={cx - candleWidth / 2}
                    y={bodyTop}
                    width={candleWidth}
                    height={bodyH}
                    rx={1}
                    fill={color}
                    fillOpacity={hoverIdx === i ? 1 : 0.9}
                  />
                </g>
              );
            })
          )}

          {/* Hover Crosshair */}
          {hoverIdx !== null && bars[hoverIdx] && (
            <g>
              <line
                x1={xForIndex(hoverIdx)}
                y1={padTop}
                x2={xForIndex(hoverIdx)}
                y2={volTop + volHeight}
                stroke="#1d4ed8"
                strokeOpacity="0.4"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <line
                x1={padLeft}
                y1={yForPrice(bars[hoverIdx].close)}
                x2={padLeft + plotWidth}
                y2={yForPrice(bars[hoverIdx].close)}
                stroke="#1d4ed8"
                strokeOpacity="0.35"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <circle
                cx={xForIndex(hoverIdx)}
                cy={yForPrice(bars[hoverIdx].close)}
                r="4.5"
                fill="#1d4ed8"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          )}

          {/* X-axis Labels */}
          {uniqueXIndices.map((idx) => {
            const b = bars[idx];
            if (!b) return null;
            const anchor =
              idx === 0 ? "start" : idx === bars.length - 1 ? "end" : "middle";
            return (
              <text
                key={`x-${idx}`}
                x={xForIndex(idx)}
                y={height - 6}
                textAnchor={anchor}
                fontSize="10"
                fill="#64748b"
              >
                {b.label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

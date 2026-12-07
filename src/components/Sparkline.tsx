"use client";

import React from "react";
import { OhlcvBar } from "@/lib/types";

interface SparklineProps {
  bars: OhlcvBar[];
  positive: boolean;
  width?: number;
  height?: number;
}

export function Sparkline({
  bars,
  positive,
  width = 72,
  height = 24,
}: SparklineProps) {
  if (!bars || bars.length < 2) {
    return <div style={{ width, height }} className="bg-slate-100 rounded" />;
  }

  const values = bars.map((b) => b.close);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pad = 2;

  const points = values
    .map((val, i) => {
      const x = (i / (values.length - 1)) * (width - pad * 2) + pad;
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const stroke = positive ? "#059669" : "#e11d48";

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible shrink-0"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

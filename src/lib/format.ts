import { CurrencyCode } from "./types";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberInFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(amount: number, currency: CurrencyCode = "INR"): string {
  if (!Number.isFinite(amount)) return currency === "INR" ? "₹0.00" : "$0.00";
  return currency === "INR" ? inrFormatter.format(amount) : usdFormatter.format(amount);
}

export function formatInr(amount: number, compact = false): string {
  if (!Number.isFinite(amount)) return "₹0.00";
  return compact ? inrCompactFormatter.format(amount) : inrFormatter.format(amount);
}

export function formatSignedInr(amount: number): string {
  if (!Number.isFinite(amount)) return "₹0.00";
  const prefix = amount > 0 ? "+" : amount < 0 ? "-" : "";
  return `${prefix}${inrFormatter.format(Math.abs(amount))}`;
}

export function formatIndexValue(value: number): string {
  if (!Number.isFinite(value)) return "0.00";
  return numberInFormatter.format(value);
}

export function formatPercent(value: number, showPlus = true): string {
  if (!Number.isFinite(value)) return "0.00%";
  const prefix = showPlus && value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(2)}%`;
}

export function formatVolume(volume: number): string {
  if (!Number.isFinite(volume)) return "0";
  if (volume >= 1_000_000_000) return `${(volume / 1_000_000_000).toFixed(2)}B`;
  if (volume >= 1_000_000) return `${(volume / 1_000_000).toFixed(2)}M`;
  if (volume >= 1_000) return `${(volume / 1_000).toFixed(1)}K`;
  return volume.toString();
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

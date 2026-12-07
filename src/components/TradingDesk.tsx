"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Wallet } from "lucide-react";
import { formatCurrency, formatInr } from "@/lib/format";
import { EnrichedHolding, OrderSide, Stock } from "@/lib/types";

interface TradingDeskProps {
  stock: Stock;
  cashBalanceInr: number;
  usdToInr: number;
  holding?: EnrichedHolding;
  onExecuteOrder: (params: {
    symbol: string;
    side: OrderSide;
    quantity: number;
  }) => Promise<void>;
}

export function TradingDesk({
  stock,
  cashBalanceInr,
  usdToInr,
  holding,
  onExecuteOrder,
}: TradingDeskProps) {
  const [side, setSide] = useState<OrderSide>("BUY");
  const [qtyInput, setQtyInput] = useState<string>("5");
  const [submitting, setSubmitting] = useState(false);

  const fxRate = stock.currency === "USD" ? usdToInr : 1;
  const pricePerShareInr = stock.price * fxRate;
  const quantity = Math.max(0, Math.floor(Number(qtyInput) || 0));
  const orderValueInr = quantity * pricePerShareInr;
  const orderValueNative = quantity * stock.price;
  const heldQty = holding?.quantity ?? 0;

  const maxBuyQty = useMemo(() => {
    if (pricePerShareInr <= 0) return 0;
    return Math.floor(cashBalanceInr / pricePerShareInr);
  }, [cashBalanceInr, pricePerShareInr]);

  const validationError = useMemo(() => {
    if (quantity <= 0) return "Enter a whole share quantity of at least 1.";
    if (side === "BUY" && orderValueInr > cashBalanceInr) {
      return `Insufficient virtual cash (short by ${formatInr(
        orderValueInr - cashBalanceInr
      )}).`;
    }
    if (side === "SELL" && quantity > heldQty) {
      return heldQty === 0
        ? `You do not hold any shares of ${stock.symbol}.`
        : `Only ${heldQty} shares of ${stock.symbol} available to sell.`;
    }
    return null;
  }, [quantity, side, orderValueInr, cashBalanceInr, heldQty, stock.symbol]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validationError || submitting) return;
    setSubmitting(true);
    try {
      await onExecuteOrder({
        symbol: stock.symbol,
        side,
        quantity,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreset = (val: number | "MAX") => {
    if (val === "MAX") {
      const m = side === "BUY" ? maxBuyQty : heldQty;
      setQtyInput(String(Math.max(1, m)));
    } else {
      setQtyInput(String(val));
    }
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-linear-to-r from-slate-50 to-blue-50/40">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Paper-Trading Desk</h3>
          <p className="text-[11px] text-slate-500">Instant Market Order Execution</p>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 flex items-center justify-end gap-1">
            <Wallet className="w-3 h-3 text-blue-600" />
            Virtual Cash
          </div>
          <div className="text-xs font-bold text-slate-900 tabular-nums">
            {formatInr(cashBalanceInr)}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
        {/* Selected Ticker Pill */}
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
          <div>
            <div className="text-xs font-bold text-slate-900">
              {stock.symbol}{" "}
              <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded ml-1">
                {stock.exchange}
              </span>
            </div>
            <div className="text-[11px] text-slate-500">
              Held: <span className="font-semibold text-slate-700 tabular-nums">{heldQty}</span> shares
            </div>
          </div>
          <div className="text-right tabular-nums">
            <div className="text-xs font-bold text-slate-900">
              {formatCurrency(stock.price, stock.currency)}
            </div>
            {stock.currency === "USD" && (
              <div className="text-[10px] text-slate-400">
                ₹{pricePerShareInr.toLocaleString("en-IN", { maximumFractionDigits: 2 })} / sh
              </div>
            )}
          </div>
        </div>

        {/* BUY / SELL Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100">
          <button
            type="button"
            onClick={() => setSide("BUY")}
            className={`py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
              side === "BUY"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Market Buy
          </button>
          <button
            type="button"
            onClick={() => setSide("SELL")}
            className={`py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
              side === "SELL"
                ? "bg-rose-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Market Sell
          </button>
        </div>

        {/* Quantity Input & Quick Presets */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="order-qty" className="font-semibold text-slate-700">
              Quantity (Shares)
            </label>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {side === "BUY" ? `Max Buy: ${maxBuyQty}` : `Available: ${heldQty}`}
            </span>
          </div>

          <input
            id="order-qty"
            type="number"
            min={1}
            step={1}
            value={qtyInput}
            onChange={(e) => setQtyInput(e.target.value)}
            className="w-full px-3 py-2 text-sm font-semibold tabular-nums rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />

          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {([1, 5, 10, 25, "MAX"] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handlePreset(preset)}
                className="py-1 rounded-md text-[11px] font-semibold bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200/80 text-slate-600 transition-colors cursor-pointer tabular-nums"
              >
                {preset === "MAX" ? "Max" : `+${preset}`}
              </button>
            ))}
          </div>
        </div>

        {/* Order Breakdown */}
        <div className="p-3 rounded-lg bg-slate-50/90 border border-slate-200/70 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Order Type</span>
            <span className="font-semibold text-slate-800">Market · Instant</span>
          </div>
          {stock.currency === "USD" && (
            <div className="flex items-center justify-between tabular-nums">
              <span className="text-slate-500">Native Value (FX ₹{usdToInr.toFixed(2)})</span>
              <span className="font-medium text-slate-700">
                {formatCurrency(orderValueNative, "USD")}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between tabular-nums pt-1 border-t border-slate-200/70">
            <span className="font-semibold text-slate-700">Estimated Total (INR)</span>
            <span className="text-sm font-bold text-slate-900">
              {formatInr(orderValueInr)}
            </span>
          </div>
          <div className="flex items-center justify-between tabular-nums text-[11px]">
            <span className="text-slate-400">Cash After Order</span>
            <span className="font-medium text-slate-600">
              {side === "BUY"
                ? formatInr(Math.max(0, cashBalanceInr - orderValueInr))
                : formatInr(cashBalanceInr + orderValueInr)}
            </span>
          </div>
        </div>

        {/* Live Validation Message */}
        {validationError ? (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{validationError}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 px-1">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Order validated against live virtual cash &amp; position limits.</span>
          </div>
        )}

        <button
          type="submit"
          disabled={Boolean(validationError) || submitting}
          className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold text-white shadow-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            side === "BUY"
              ? "bg-emerald-600 hover:bg-emerald-700"
              : "bg-rose-600 hover:bg-rose-700"
          }`}
        >
          {submitting
            ? "Executing Order..."
            : `${side === "BUY" ? "Buy" : "Sell"} ${quantity || 0} ${stock.symbol} · ${formatInr(
                orderValueInr
              )}`}
        </button>
      </form>
    </section>
  );
}

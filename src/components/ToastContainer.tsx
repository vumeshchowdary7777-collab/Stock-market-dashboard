"use client";

import React from "react";
import { AlertTriangle, BellRing, CheckCircle2, X } from "lucide-react";

export interface ToastMessage {
  id: string;
  type: "alert" | "success" | "error";
  title: string;
  description: string;
  symbol?: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  onSelectSymbol?: (symbol: string) => void;
}

export function ToastContainer({
  toasts,
  onDismiss,
  onSelectSymbol,
}: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === "alert"
            ? "bg-white border-amber-300 shadow-lg ring-1 ring-amber-400/20"
            : toast.type === "error"
            ? "bg-white border-rose-300 shadow-lg"
            : "bg-white border-emerald-300 shadow-lg";

        return (
          <div
            key={toast.id}
            onClick={() => {
              if (toast.symbol && onSelectSymbol) {
                onSelectSymbol(toast.symbol);
              }
            }}
            className={`pointer-events-auto rounded-xl border p-3.5 flex items-start gap-3 transition-all ${styles} ${
              toast.symbol ? "cursor-pointer hover:bg-slate-50" : ""
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === "alert" ? (
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <BellRing className="w-4 h-4" />
                </div>
              ) : toast.type === "error" ? (
                <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-slate-900">{toast.title}</div>
              <div className="text-xs text-slate-600 mt-0.5 leading-snug">
                {toast.description}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss(toast.id);
              }}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

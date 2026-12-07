import { NextRequest, NextResponse } from "next/server";
import {
  computePortfolioSummary,
  ensureDatabase,
  executeOrder,
  resetDatabase,
  withDbLock,
} from "@/lib/db";
import { OrderSide } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format");

    const data = await withDbLock(() => {
      const db = ensureDatabase();
      return {
        portfolio: computePortfolioSummary(db),
        lastUpdated: db.lastUpdated,
      };
    });

    if (format === "csv") {
      const headers = [
        "Trade ID",
        "Timestamp",
        "Symbol",
        "Company",
        "Exchange",
        "Side",
        "Quantity",
        "Execution Price",
        "Currency",
        "FX Rate (USD/INR)",
        "Total (INR)",
        "Realized P&L (INR)",
      ];

      const escapeCsv = (val: string | number | null) => {
        if (val === null || val === undefined) return "";
        const str = String(val);
        if (str.includes(",") || str.includes('"') || str.includes("\n")) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const rows = data.portfolio.trades.map((t) =>
        [
          t.id,
          t.timestamp,
          t.symbol,
          t.name,
          t.exchange,
          t.side,
          t.quantity,
          t.price.toFixed(2),
          t.currency,
          t.fxRate.toFixed(2),
          t.totalInr.toFixed(2),
          t.realizedPnlInr !== null ? t.realizedPnlInr.toFixed(2) : "",
        ]
          .map(escapeCsv)
          .join(",")
      );

      const csv = [headers.join(","), ...rows].join("\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="marketpulse-trade-ledger.csv"',
        },
      });
    }

    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load portfolio";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action?: string;
      symbol?: string;
      side?: OrderSide;
      quantity?: number;
    };

    if (body.action === "reset") {
      const result = await withDbLock(() => {
        const db = resetDatabase();
        return {
          portfolio: computePortfolioSummary(db),
          lastUpdated: db.lastUpdated,
        };
      });
      return NextResponse.json(result);
    }

    if (!body.symbol || !body.side || body.quantity === undefined) {
      return NextResponse.json(
        { error: "Missing required order fields: symbol, side, quantity." },
        { status: 400 }
      );
    }

    const result = await withDbLock(() => {
      const db = ensureDatabase();
      return executeOrder(db, {
        symbol: body.symbol!,
        side: body.side!,
        quantity: Number(body.quantity),
      });
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Order execution failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

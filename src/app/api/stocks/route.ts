import { NextRequest, NextResponse } from "next/server";
import {
  ensureDatabase,
  resetDatabase,
  simulateMarketTick,
  withDbLock,
} from "@/lib/db";
import { PriceAlert } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const sector = (searchParams.get("sector") ?? "ALL").trim();
    const market = (searchParams.get("market") ?? "ALL").trim().toUpperCase();
    const shouldTick =
      searchParams.get("tick") === "true" || searchParams.get("tick") === "1";

    const result = await withDbLock(() => {
      let db = ensureDatabase();
      let newlyTriggeredAlerts: PriceAlert[] = [];

      if (shouldTick) {
        const tickRes = simulateMarketTick(db);
        db = tickRes.db;
        newlyTriggeredAlerts = tickRes.newlyTriggeredAlerts;
      }

      const allSectors = Array.from(new Set(db.stocks.map((s) => s.sector))).sort();

      const filtered = db.stocks.filter((stock) => {
        if (market !== "ALL" && stock.market !== market) return false;
        if (sector !== "ALL" && stock.sector.toLowerCase() !== sector.toLowerCase()) {
          return false;
        }
        if (q) {
          const hay = `${stock.symbol} ${stock.name} ${stock.sector} ${stock.exchange}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      return {
        stocks: filtered,
        indices: db.indices,
        sectors: allSectors,
        usdToInr: db.usdToInr,
        lastUpdated: db.lastUpdated,
        newlyTriggeredAlerts,
      };
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load stocks";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: { action?: string } = {};
    try {
      body = await request.json();
    } catch {
      body = { action: "tick" };
    }

    const result = await withDbLock(() => {
      if (body.action === "reset") {
        const db = resetDatabase();
        return {
          stocks: db.stocks,
          indices: db.indices,
          usdToInr: db.usdToInr,
          lastUpdated: db.lastUpdated,
          newlyTriggeredAlerts: [] as PriceAlert[],
        };
      }

      const db = ensureDatabase();
      const { db: updated, newlyTriggeredAlerts } = simulateMarketTick(db);
      return {
        stocks: updated.stocks,
        indices: updated.indices,
        usdToInr: updated.usdToInr,
        lastUpdated: updated.lastUpdated,
        newlyTriggeredAlerts,
      };
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update market tick";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

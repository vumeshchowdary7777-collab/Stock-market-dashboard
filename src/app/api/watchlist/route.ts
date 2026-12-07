import { NextRequest, NextResponse } from "next/server";
import { ensureDatabase, saveDatabase, withDbLock } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await withDbLock(() => {
      const db = ensureDatabase();
      const stockMap = new Map(db.stocks.map((s) => [s.symbol, s]));
      const items = db.watchlist
        .map((sym) => stockMap.get(sym))
        .filter((s) => Boolean(s));
      return {
        watchlist: db.watchlist,
        items,
      };
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load watchlist";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      symbol?: string;
      action?: "add" | "remove" | "toggle";
    };

    const symbol = (body.symbol ?? "").trim().toUpperCase();
    if (!symbol) {
      return NextResponse.json({ error: "Ticker symbol is required." }, { status: 400 });
    }

    const result = await withDbLock(() => {
      const db = ensureDatabase();
      const existsInMarket = db.stocks.some((s) => s.symbol === symbol);
      if (!existsInMarket) {
        throw new Error(`Ticker "${symbol}" does not exist.`);
      }

      const action = body.action ?? "add";
      const idx = db.watchlist.indexOf(symbol);

      if (action === "remove") {
        if (idx >= 0) db.watchlist.splice(idx, 1);
      } else if (action === "toggle") {
        if (idx >= 0) db.watchlist.splice(idx, 1);
        else db.watchlist.push(symbol);
      } else {
        if (idx === -1) db.watchlist.push(symbol);
      }

      saveDatabase(db);
      return { watchlist: db.watchlist };
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update watchlist";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let symbol = (searchParams.get("symbol") ?? "").trim().toUpperCase();

    if (!symbol) {
      try {
        const body = (await request.json()) as { symbol?: string };
        symbol = (body.symbol ?? "").trim().toUpperCase();
      } catch {
        // ignore empty body
      }
    }

    if (!symbol) {
      return NextResponse.json({ error: "Ticker symbol is required." }, { status: 400 });
    }

    const result = await withDbLock(() => {
      const db = ensureDatabase();
      db.watchlist = db.watchlist.filter((s) => s !== symbol);
      saveDatabase(db);
      return { watchlist: db.watchlist };
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to remove ticker";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

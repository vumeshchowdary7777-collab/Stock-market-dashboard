import { NextRequest, NextResponse } from "next/server";
import {
  ensureDatabase,
  evaluateAlerts,
  saveDatabase,
  withDbLock,
} from "@/lib/db";
import { round2 } from "@/lib/format";
import { AlertCondition, PriceAlert } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await withDbLock(() => {
      const db = ensureDatabase();
      return { alerts: db.alerts };
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch alerts";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      symbol?: string;
      condition?: AlertCondition;
      targetPrice?: number;
    };

    const symbol = (body.symbol ?? "").trim().toUpperCase();
    const condition = body.condition;
    const targetPrice = round2(Number(body.targetPrice));

    if (!symbol) {
      return NextResponse.json({ error: "Symbol is required." }, { status: 400 });
    }
    if (condition !== "ABOVE" && condition !== "BELOW") {
      return NextResponse.json(
        { error: "Condition must be ABOVE or BELOW." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
      return NextResponse.json(
        { error: "Target price must be a positive number." },
        { status: 400 }
      );
    }

    const result = await withDbLock(() => {
      const db = ensureDatabase();
      const stock = db.stocks.find((s) => s.symbol === symbol);
      if (!stock) {
        throw new Error(`Ticker "${symbol}" was not found.`);
      }

      const alert: PriceAlert = {
        id: `ALT-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
        symbol: stock.symbol,
        condition,
        targetPrice,
        currency: stock.currency,
        status: "ACTIVE",
        createdAt: new Date().toISOString(),
        triggeredAt: null,
        triggeredPrice: null,
      };

      db.alerts.unshift(alert);
      const newlyTriggeredAlerts = evaluateAlerts(db);
      saveDatabase(db);

      const saved = db.alerts.find((a) => a.id === alert.id) ?? alert;
      return {
        alert: saved,
        alerts: db.alerts,
        newlyTriggeredAlerts,
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create alert";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      id?: string;
      action?: "trigger" | "reset";
    };

    const id = (body.id ?? "").trim();
    if (!id) {
      return NextResponse.json({ error: "Alert id is required." }, { status: 400 });
    }

    const result = await withDbLock(() => {
      const db = ensureDatabase();
      const alert = db.alerts.find((a) => a.id === id);
      if (!alert) {
        throw new Error("Alert not found.");
      }

      const stock = db.stocks.find((s) => s.symbol === alert.symbol);

      if (body.action === "reset") {
        alert.status = "ACTIVE";
        alert.triggeredAt = null;
        alert.triggeredPrice = null;
      } else {
        alert.status = "TRIGGERED";
        alert.triggeredAt = new Date().toISOString();
        alert.triggeredPrice = stock ? stock.price : alert.targetPrice;
      }

      saveDatabase(db);
      return { alert, alerts: db.alerts };
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update alert";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let id = (searchParams.get("id") ?? "").trim();

    if (!id) {
      try {
        const body = (await request.json()) as { id?: string };
        id = (body.id ?? "").trim();
      } catch {
        // ignore empty body
      }
    }

    if (!id) {
      return NextResponse.json({ error: "Alert id is required." }, { status: 400 });
    }

    const result = await withDbLock(() => {
      const db = ensureDatabase();
      db.alerts = db.alerts.filter((a) => a.id !== id);
      saveDatabase(db);
      return { alerts: db.alerts };
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete alert";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

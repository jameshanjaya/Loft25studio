import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { applySoRows, applySync, type SoRow } from "@/lib/store";
import {
  STATUSES,
  defaultPoAdvice,
  parseWibTimestamp,
  toNumber,
  type ShiftEntry,
  type StockItemInput,
  type StockStatus,
} from "@/lib/stock";

export const dynamic = "force-dynamic";

const MAX_ITEMS = 50;
const MAX_SHIFTS = 40;
const MAX_TEXT = 80;
const MAX_NOTE = 240;

function tokensMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function readBearer(header: string | null): string | null {
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

function optionalNumber(value: unknown): number | null | undefined {
  if (value === undefined) return null;
  if (value === null || value === "") return null;
  const parsed = toNumber(value);
  if (parsed === null || parsed < 0) return undefined;
  return parsed;
}

function optionalText(value: unknown, max: number): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (!text) return null;
  if (text.length > max) return undefined;
  return text;
}

function isSoRowList(raw: unknown): boolean {
  if (!Array.isArray(raw) || raw.length === 0) return false;
  return raw.every((entry) => {
    if (!entry || typeof entry !== "object") return false;
    const row = entry as Record<string, unknown>;
    return row.unit === undefined && row.threshold === undefined && typeof row.name === "string";
  });
}

function parseSoRows(raw: unknown): SoRow[] | string {
  if (!Array.isArray(raw)) return "items harus berupa daftar";
  if (raw.length === 0) return "items tidak boleh kosong";
  if (raw.length > MAX_ITEMS) return "items terlalu banyak";

  const rows: SoRow[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") return "setiap item harus berupa objek";
    const row = entry as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.trim() : "";
    const qty = row.qty === null || row.qty === undefined || row.qty === "" ? null : toNumber(row.qty);
    const incomingQty =
      row.incomingQty === undefined || row.incomingQty === null || row.incomingQty === ""
        ? undefined
        : toNumber(row.incomingQty);
    if (!name || name.length > MAX_TEXT) return "nama item tidak valid";
    if (row.qty !== null && row.qty !== undefined && row.qty !== "" && (qty === null || qty < 0)) {
      return "qty item tidak valid";
    }
    if (incomingQty === null || (incomingQty !== undefined && incomingQty < 0)) {
      return "incomingQty item tidak valid";
    }
    if (seen.has(name.toLowerCase())) return "nama item dobel";
    seen.add(name.toLowerCase());
    rows.push({ name, qty, incomingQty: incomingQty ?? undefined });
  }
  return rows;
}

function parseItems(raw: unknown): StockItemInput[] | string {
  if (!Array.isArray(raw)) return "items harus berupa daftar";
  if (raw.length === 0) return "items tidak boleh kosong";
  if (raw.length > MAX_ITEMS) return "items terlalu banyak";

  const items: StockItemInput[] = [];
  const seen = new Set<string>();

  for (const entry of raw) {
    if (!entry || typeof entry !== "object") return "setiap item harus berupa objek";
    const row = entry as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.trim() : "";
    const category = typeof row.category === "string" ? row.category.trim() : "";
    const unit = typeof row.unit === "string" ? row.unit.trim() : "";
    const threshold = toNumber(row.threshold);
    const qty = row.qty === null || row.qty === undefined || row.qty === "" ? null : toNumber(row.qty);
    const incomingQty =
      row.incomingQty === null || row.incomingQty === undefined || row.incomingQty === ""
        ? 0
        : toNumber(row.incomingQty);
    const forecast7dQty = optionalNumber(row.forecast7dQty);
    const fallback = defaultPoAdvice(
      qty,
      threshold ?? 0,
      forecast7dQty ?? null,
      toNumber(row.orderPack),
    );
    const recommendedPoQty =
      row.recommendedPoQty === undefined
        ? fallback.recommendedPoQty
        : row.recommendedPoQty === null || row.recommendedPoQty === ""
          ? null
          : toNumber(row.recommendedPoQty);
    const poReason =
      typeof row.poReason === "string" && row.poReason.trim()
        ? row.poReason.trim()
        : fallback.poReason;
    const status =
      typeof row.status === "string" && (STATUSES as readonly string[]).includes(row.status)
        ? (row.status as StockStatus)
        : null;
    const orderPackLabel =
      typeof row.orderPackLabel === "string" && row.orderPackLabel.trim()
        ? row.orderPackLabel.trim()
        : null;

    if (!name || name.length > MAX_TEXT) return "nama item tidak valid";
    if (category.length > MAX_TEXT) return "kategori item tidak valid";
    if (!unit || unit.length > 16) return "satuan item tidak valid";
    if (threshold === null || threshold <= 0) return "threshold item tidak valid";
    if (qty !== null && (qty < 0 || Number.isNaN(qty))) return "qty item tidak valid";
    if (incomingQty === null || incomingQty < 0) return "incomingQty item tidak valid";
    if (forecast7dQty === undefined) return "forecast7dQty item tidak valid";
    if (recommendedPoQty !== null && recommendedPoQty < 0) return "recommendedPoQty tidak valid";
    if (poReason.length > MAX_NOTE) return "poReason terlalu panjang";
    if (orderPackLabel && orderPackLabel.length > MAX_TEXT) return "orderPackLabel terlalu panjang";
    if (row.status !== undefined && row.status !== null && status === null) return "status item tidak valid";
    if (seen.has(name.toLowerCase())) return "nama item dobel";
    seen.add(name.toLowerCase());

    const consumption14dQty = optionalNumber(row.consumption14dQty);
    const avgDailyQty = optionalNumber(row.avgDailyQty);
    const buffer3dQty = optionalNumber(row.buffer3dQty);
    const targetStock = optionalNumber(row.targetStock);
    const rawNeedQty = optionalNumber(row.rawNeedQty);
    const orderPack = optionalNumber(row.orderPack);
    if (
      consumption14dQty === undefined ||
      avgDailyQty === undefined ||
      buffer3dQty === undefined ||
      targetStock === undefined ||
      rawNeedQty === undefined ||
      orderPack === undefined
    ) {
      return "angka forecast item tidak valid";
    }

    items.push({
      name,
      category,
      unit,
      qty,
      incomingQty,
      threshold,
      consumption14dQty,
      avgDailyQty,
      forecast7dQty,
      buffer3dQty,
      targetStock,
      rawNeedQty,
      recommendedPoQty,
      recommendedPoIsWeeklyBaseline: row.recommendedPoIsWeeklyBaseline === true,
      poReason,
      status,
      orderPack,
      orderPackLabel,
    });
  }

  return items;
}

function parseShifts(raw: unknown): ShiftEntry[] | string {
  if (!Array.isArray(raw)) return "shifts harus berupa daftar";
  if (raw.length > MAX_SHIFTS) return "shifts terlalu banyak";

  const shifts: ShiftEntry[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") return "setiap shift harus berupa objek";
    const row = entry as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!name || name.length > MAX_TEXT) return "nama shift tidak valid";

    const fullName = optionalText(row.fullName, MAX_TEXT);
    const shiftLabel = optionalText(row.shiftLabel, MAX_TEXT);
    const jamMasuk = optionalText(row.jamMasuk, 32);
    const jamPulang = optionalText(row.jamPulang, 32);
    const notes = optionalText(row.notes, MAX_NOTE);
    const dateLabel = optionalText(row.dateLabel, MAX_TEXT);
    const weekLabel = optionalText(row.weekLabel, MAX_TEXT);
    if (
      fullName === undefined && row.fullName !== undefined ||
      shiftLabel === undefined && row.shiftLabel !== undefined ||
      jamMasuk === undefined && row.jamMasuk !== undefined ||
      jamPulang === undefined && row.jamPulang !== undefined ||
      notes === undefined && row.notes !== undefined ||
      dateLabel === undefined && row.dateLabel !== undefined ||
      weekLabel === undefined && row.weekLabel !== undefined
    ) {
      return "data shift tidak valid";
    }

    shifts.push({
      name,
      fullName: fullName ?? null,
      shiftLabel: shiftLabel ?? null,
      jamMasuk: jamMasuk ?? null,
      jamPulang: jamPulang ?? null,
      notes: notes ?? null,
      dateLabel: dateLabel ?? null,
      weekLabel: weekLabel ?? null,
    });
  }
  return shifts;
}

function parseUpdatedAt(value: unknown): Date | string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") return "updatedAtWib tidak valid";
  const parsed = parseWibTimestamp(value);
  if (!parsed) return "updatedAtWib tidak valid";
  return parsed;
}

export async function POST(request: Request) {
  const expected = process.env.SYNC_TOKEN?.trim() ?? "";
  if (expected === "") {
    return NextResponse.json({ error: "Sync belum dikonfigurasi" }, { status: 503 });
  }

  const provided = readBearer(request.headers.get("authorization"));
  if (!provided || !tokensMatch(provided, expected)) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON tidak valid" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const hasItems = payload.items !== undefined;
  const hasShifts = payload.shifts !== undefined;
  const hasNote = payload.posWindowNote !== undefined;
  const hasUpdated = payload.updatedAtWib !== undefined;

  if (!hasItems && !hasShifts && !hasNote && !hasUpdated) {
    return NextResponse.json({ error: "Tidak ada data untuk di-sync" }, { status: 400 });
  }

  let items: StockItemInput[] | undefined;
  let soRows: SoRow[] | undefined;
  if (hasItems && isSoRowList(payload.items)) {
    const parsed = parseSoRows(payload.items);
    if (typeof parsed === "string") {
      return NextResponse.json({ error: parsed }, { status: 400 });
    }
    soRows = parsed;
  } else if (hasItems) {
    const parsed = parseItems(payload.items);
    if (typeof parsed === "string") {
      return NextResponse.json({ error: parsed }, { status: 400 });
    }
    items = parsed;
  }

  let shifts: ShiftEntry[] | undefined;
  if (hasShifts) {
    const parsed = parseShifts(payload.shifts);
    if (typeof parsed === "string") {
      return NextResponse.json({ error: parsed }, { status: 400 });
    }
    shifts = parsed;
  }

  let posWindowNote: string | undefined;
  if (hasNote) {
    if (typeof payload.posWindowNote !== "string" || payload.posWindowNote.trim().length > MAX_NOTE) {
      return NextResponse.json({ error: "posWindowNote tidak valid" }, { status: 400 });
    }
    posWindowNote = payload.posWindowNote.trim();
  }

  const updatedAt = parseUpdatedAt(payload.updatedAtWib);
  if (typeof updatedAt === "string") {
    return NextResponse.json({ error: updatedAt }, { status: 400 });
  }

  try {
    if (soRows) {
      if (hasShifts || hasNote) {
        await applySync({
          updatedAt: updatedAt ?? new Date(),
          posWindowNote,
          shifts,
        });
      }
      await applySoRows(soRows, updatedAt ?? new Date());
    } else {
      await applySync({
        updatedAt: updatedAt ?? (hasItems || hasShifts || hasNote ? new Date() : undefined),
        posWindowNote,
        items,
        shifts,
      });
    }
    return NextResponse.json({
      ok: true,
      items: soRows?.length ?? items?.length ?? null,
      shifts: shifts?.length ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("item tidak ditemukan:")) {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json({ error: "Gagal menyimpan snapshot" }, { status: 500 });
  }
}

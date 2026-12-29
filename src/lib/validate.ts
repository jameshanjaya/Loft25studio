import {
  SOTO_HARIAN_LABEL,
  SOTO_MINGGUAN_LABEL,
  isSotoIntegerUnit,
  sotoItemsForMode,
  type SotoModeId,
} from "./soto";
import {
  DEFAULT_SESSION,
  EXTRA_UNITS,
  SO_HARIAN_LABEL,
  SO_MINGGUAN_LABEL,
  isExtraUnit,
  isIntegerUnit,
  isSessionId,
  makeMatchaCount,
  parseDecimal,
  parseInteger,
  sessionLabel,
  type ExtraItem,
  type MatchaCount,
  type SessionId,
} from "./so";

const MAX_NAME = 80;
const MAX_NOTES = 280;
const MAX_EXTRA = 30;
const MAX_SESSION_LABEL = 80;

export type ValidatedSo = {
  outlet?: "LOFT25" | "SOTO";
  session: SessionId;
  session_label: string;
  reporter_name: string;
  telegram_user_id: string | null;
  matcha_mori: MatchaCount;
  matcha_hikari: MatchaCount;
  cup_12oz_pcs: number;
  cup_22oz_pcs: number;
  extra_items: ExtraItem[];
  notes: string;
};

function asTrimmedString(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  return trimmed;
}

function asOptionalNotes(value: unknown): string | null {
  if (value == null) return "";
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length > MAX_NOTES) return null;
  return trimmed;
}

function asTelegramId(value: unknown): string | null | undefined {
  if (value == null || value === "") return null;
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return String(value);
  if (typeof value === "string" && /^\d{1,20}$/.test(value.trim())) return value.trim();
  return undefined;
}

function asNumberField(value: unknown, kind: "decimal" | "integer"): number | null {
  if (value == null || value === "") {
    return kind === "integer" ? 0 : 0;
  }
  if (typeof value === "number") {
    if (kind === "integer") {
      if (!Number.isInteger(value) || value < 0 || value > 1_000_000) return null;
      return value;
    }
    if (!Number.isFinite(value) || value < 0 || value > 1_000_000) return null;
    return Math.round(value * 1000) / 1000;
  }
  if (typeof value === "string") {
    return kind === "integer" ? parseInteger(value) : parseDecimal(value);
  }
  return null;
}

function asRequiredNumber(value: unknown, kind: "decimal" | "integer"): number | null {
  if (value == null || value === "") return null;
  return asNumberField(value, kind);
}

function nestedRecord(value: unknown): Record<string, unknown> | null {
  if (value == null || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asMatchaCount(
  input: Record<string, unknown>,
  nestedKey: "matcha_mori" | "matcha_hikari",
): MatchaCount | null {
  const nested = nestedRecord(input[nestedKey]);
  const packsRaw = nested?.packs ?? input[`${nestedKey}_packs`];
  const looseRaw = nested?.loose_grams ?? input[`${nestedKey}_loose_grams`];
  const legacyTotal = input[`${nestedKey}_gram`];

  if (packsRaw == null && looseRaw == null && legacyTotal != null && legacyTotal !== "") {
    const total = asRequiredNumber(legacyTotal, "decimal");
    if (total == null) return null;
    return makeMatchaCount(0, total);
  }

  const packs = asNumberField(packsRaw ?? 0, "integer");
  const loose = asNumberField(looseRaw ?? 0, "decimal");
  if (packs == null || loose == null) return null;
  return makeMatchaCount(packs, loose);
}

export function validateSubmission(body: unknown): { ok: true; data: ValidatedSo } | { ok: false; error: string } {
  if (body == null || typeof body !== "object") {
    return { ok: false, error: "Data SO tidak valid." };
  }
  const input = body as Record<string, unknown>;

  const session = input.session == null || input.session === "" ? DEFAULT_SESSION : input.session;
  if (!isSessionId(session)) {
    return { ok: false, error: "Sesi SO tidak valid." };
  }

  const session_label = resolveSessionLabel(session, input.session_label);
  if (!session_label) {
    return { ok: false, error: "Label SO tidak valid." };
  }

  const reporter = asTrimmedString(input.reporter_name, MAX_NAME);
  if (!reporter) {
    return { ok: false, error: "Nama pelapor wajib diisi." };
  }

  const telegramId = asTelegramId(input.telegram_user_id);
  if (telegramId === undefined) {
    return { ok: false, error: "ID Telegram tidak valid." };
  }

  if (input.outlet != null && String(input.outlet).trim().toUpperCase() === "SOTO") {
    const sotoNotes = asOptionalNotes(input.notes);
    const sotoExtra = input.extra_items ?? [];
    return validateSotoItems(input, sotoExtra, {
      session,
      reporter_name: reporter,
      telegram_user_id: telegramId,
      notes: sotoNotes,
    });
  }

  const mori = asMatchaCount(input, "matcha_mori");
  const hikari = asMatchaCount(input, "matcha_hikari");
  const cup12 = asRequiredNumber(input.cup_12oz_pcs, "integer");
  const cup22 = asRequiredNumber(input.cup_22oz_pcs, "integer");
  if (mori == null || hikari == null) {
    return { ok: false, error: "Pack matcha harus angka bulat, dan gram sisa harus angka 0 atau lebih." };
  }
  if (cup12 == null || cup22 == null) {
    return { ok: false, error: "Cup 12oz dan Cup 22oz harus angka bulat 0 atau lebih." };
  }

  const notes = asOptionalNotes(input.notes);
  if (notes == null) {
    return { ok: false, error: "Catatan terlalu panjang." };
  }

  const extraRaw = input.extra_items ?? [];
  if (!Array.isArray(extraRaw) || extraRaw.length > MAX_EXTRA) {
    return { ok: false, error: "Item tambahan tidak valid." };
  }

  const extra_items: ExtraItem[] = [];
  for (const row of extraRaw) {
    if (row == null || typeof row !== "object") {
      return { ok: false, error: "Item tambahan tidak valid." };
    }
    const item = row as Record<string, unknown>;
    const name = asTrimmedString(item.name, MAX_NAME);
    const unit = item.unit;
    const qty = asRequiredNumber(item.qty, typeof unit === "string" && isIntegerUnit(unit) ? "integer" : "decimal");
    if (!name || !isExtraUnit(unit) || qty == null) {
      return { ok: false, error: `Item tambahan harus punya nama, jumlah ≥ 0, dan satuan ${EXTRA_UNITS.join(" / ")}.` };
    }
    const breakdown =
      typeof item.breakdown === "string" && item.breakdown.trim() ? item.breakdown.trim().slice(0, 160) : undefined;
    extra_items.push(breakdown ? { name, qty, unit, breakdown } : { name, qty, unit });
  }

  return {
    ok: true,
    data: {
      session,
      session_label,
      reporter_name: reporter,
      telegram_user_id: telegramId,
      matcha_mori: mori,
      matcha_hikari: hikari,
      cup_12oz_pcs: cup12,
      cup_22oz_pcs: cup22,
      extra_items,
      notes,
    },
  };
}

function resolveSessionLabel(session: SessionId, raw: unknown): string | null {
  if (raw == null || raw === "") {
    return session === "closing" ? SO_HARIAN_LABEL : sessionLabel(session);
  }
  if (typeof raw !== "string") return null;
  const label = raw.trim();
  if (!label || label.length > MAX_SESSION_LABEL) return null;
  if (label === SO_HARIAN_LABEL || label === SO_MINGGUAN_LABEL) return label;
  return label;
}

export function parseLimit(raw: string | null): number | null {
  if (raw == null || raw === "") return 50;
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 200) return null;
  return value;
}

export function parseAfterId(raw: string | null): number | null | undefined {
  if (raw == null || raw === "") return undefined;
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) return null;
  return value;
}

// ---------------------------------------------------------------- Soto Oseng
export type ValidatedSotoSo = {
  outlet: "SOTO";
  session: SessionId;
  session_label: string;
  reporter_name: string;
  telegram_user_id: string | null;
  items: { name: string; qty: number; unit: string }[];
  notes: string;
};

function validateSotoItems(
  input: Record<string, unknown>,
  extraRaw: unknown,
  base: { session: SessionId; reporter_name: string; telegram_user_id: string | null; notes: string | null },
): { ok: true; data: ValidatedSo } | { ok: false; error: string } {
  if (base.notes == null) return { ok: false, error: "Catatan terlalu panjang." };
  const labelRaw = typeof input.session_label === "string" ? input.session_label.trim() : "";
  const modeRaw = typeof input.mode === "string" ? input.mode.trim().toLowerCase() : "";
  const mode: SotoModeId = modeRaw === "mingguan" || labelRaw === SOTO_MINGGUAN_LABEL ? "mingguan" : "harian";
  const session_label = mode === "mingguan" ? SOTO_MINGGUAN_LABEL : SOTO_HARIAN_LABEL;
  const list = sotoItemsForMode(mode);
  const rawItems = Array.isArray(input.items) ? input.items : Array.isArray(extraRaw) ? extraRaw : [];
  if (rawItems.length === 0) return { ok: false, error: "Isi minimal satu item SO Soto." };
  const byName = new Map(list.map((it) => [it.name, it.unit as string]));
  const seen = new Set<string>();
  const items: { name: string; qty: number; unit: string }[] = [];
  for (const row of rawItems) {
    if (row == null || typeof row !== "object") return { ok: false, error: "Item SO Soto tidak valid." };
    const item = row as Record<string, unknown>;
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const unit = byName.get(name);
    if (!unit) return { ok: false, error: "Item tidak ada di daftar SO Soto untuk mode ini." };
    if (seen.has(name)) return { ok: false, error: "Item SO Soto dobel." };
    seen.add(name);
    const qty = asRequiredNumber(item.qty, isSotoIntegerUnit(unit) ? "integer" : "decimal");
    if (qty == null) return { ok: false, error: name + " harus angka 0 atau lebih." };
    items.push({ name, qty, unit });
  }
  // Stored in the existing Loft25-shaped row: matcha/cup columns are 0, Soto items go to extra_items.
  const zero = makeMatchaCount(0, 0);
  return {
    ok: true,
    data: {
      session: base.session,
      session_label,
      reporter_name: base.reporter_name,
      telegram_user_id: base.telegram_user_id,
      matcha_mori: zero,
      matcha_hikari: zero,
      cup_12oz_pcs: 0,
      cup_22oz_pcs: 0,
      extra_items: items as unknown as ExtraItem[],
      notes: base.notes,
      outlet: "SOTO",
    } as ValidatedSo,
  };
}

/** GET /api/so?outlet= : default LOFT25 (keeps the current Sisca Loft25 poller unchanged). */
export function parseOutlet(raw: string | null): "LOFT25" | "SOTO" | null {
  if (raw == null || raw.trim() === "") return "LOFT25";
  const v = raw.trim().toUpperCase();
  if (v === "LOFT25" || v === "SOTO") return v;
  return null;
}

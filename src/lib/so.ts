export const OUTLET_CODE = "LOFT25";
export const OUTLET_LABEL = "Loft25";
export const MATCHA_PACK_SIZE_GRAMS = 500;

export const SESSIONS = [
  { id: "opening", label: "Opening (Pagi)" },
  { id: "closing", label: "Closing (Malam)" },
  { id: "midday", label: "Cek Tengah Hari" },
] as const;

export type SessionId = (typeof SESSIONS)[number]["id"];

export const EXTRA_UNITS = ["gram", "gr", "pcs", "ml", "pack", "kaleng"] as const;
export type ExtraUnit = (typeof EXTRA_UNITS)[number];

export const SO_MODES = [
  { id: "harian", toggle: "SO Harian (4)", title: "SO Harian", session_label: "SO Harian", submit: "Kirim SO Harian" },
  {
    id: "mingguan",
    toggle: "SO Mingguan (19)",
    title: "SO Mingguan",
    session_label: "SO Mingguan (Selasa)",
    submit: "Kirim SO Mingguan (19 Item)",
  },
] as const;

export type SoModeId = (typeof SO_MODES)[number]["id"];

export const WEEKLY_ITEMS = [
  { name: "Susu UHT Greenfields", unit: "ml" },
  { name: "Oatside", unit: "ml" },
  { name: "Pistachio Paste", unit: "gr" },
  { name: "Pistachio Delifru", unit: "gr" },
  { name: "Ube Powder", unit: "gr" },
  { name: "Ube Puree", unit: "gr" },
  { name: "Crimeria", unit: "ml" },
  { name: "Milac Whipping Cream", unit: "ml" },
  { name: "Lady Finger", unit: "pcs" },
  { name: "Corn Flakes", unit: "gr" },
  { name: "Corn Powder", unit: "gr" },
  { name: "Corn Syrup", unit: "ml" },
  { name: "Sugar Syrup", unit: "gr" },
  { name: "Mascarpone", unit: "gr" },
  { name: "Otten Premium Blend", unit: "gr" },
] as const;

/**
 * SO Mingguan Selasa only: items counted as intact containers + loose remainder in the base unit.
 * `containers` lists the intact-count fields (Greenfields and Oatside: dus + pack).
 * `tare` (Sugar Syrup): the loose field is the scale reading of the opened jerigen including the
 * jerigen, so `tare` is subtracted once when a reading is entered.
 */
export type WeeklyContainer = { key: string; label: string; size: number };
export type WeeklyPackRule = {
  containers: WeeklyContainer[];
  base: string;
  tare?: number;
  looseLabel: string;
};

export const WEEKLY_PACK_RULES: Record<string, WeeklyPackRule> = {
  "Susu UHT Greenfields": {
    containers: [
      { key: "dus", label: "Dus utuh", size: 12 * 980 },
      { key: "pack", label: "Pack utuh", size: 980 },
    ],
    base: "ml",
    looseLabel: "Sisa eceran (ml)",
  },
  Oatside: {
    containers: [
      { key: "dus", label: "Dus utuh", size: 6 * 980 },
      { key: "pack", label: "Pack utuh", size: 980 },
    ],
    base: "ml",
    looseLabel: "Sisa eceran (ml)",
  },
  "Pistachio Paste": {
    containers: [{ key: "pack", label: "Pack utuh", size: 980 }],
    base: "gr",
    looseLabel: "Sisa eceran (gr)",
  },
  "Pistachio Delifru": {
    containers: [{ key: "pack", label: "Pack utuh", size: 980 }],
    base: "ml",
    looseLabel: "Sisa eceran (ml)",
  },
  "Ube Powder": {
    containers: [{ key: "pack", label: "Pack utuh", size: 980 }],
    base: "gr",
    looseLabel: "Sisa eceran (gr)",
  },
  "Ube Puree": {
    containers: [{ key: "botol", label: "Botol utuh", size: 980 }],
    base: "gr",
    looseLabel: "Sisa eceran (gr)",
  },
  Crimeria: {
    containers: [{ key: "pack", label: "Pack utuh", size: 980 }],
    base: "ml",
    looseLabel: "Sisa eceran (ml)",
  },
  "Milac Whipping Cream": {
    containers: [{ key: "pack", label: "Pack utuh", size: 980 }],
    base: "ml",
    looseLabel: "Sisa eceran (ml)",
  },
  "Lady Finger": {
    containers: [{ key: "pack", label: "Pack utuh", size: 24 }],
    base: "pcs",
    looseLabel: "Sisa eceran (pcs)",
  },
  "Corn Flakes": {
    containers: [{ key: "dus", label: "Dus utuh", size: 275 }],
    base: "gr",
    looseLabel: "Sisa eceran (gr)",
  },
  "Corn Powder": {
    containers: [{ key: "pack", label: "Pack utuh", size: 980 }],
    base: "gr",
    looseLabel: "Sisa eceran (gr)",
  },
  "Corn Syrup": {
    containers: [{ key: "botol", label: "Botol utuh", size: 735 }],
    base: "ml",
    looseLabel: "Sisa eceran (ml)",
  },
  "Sugar Syrup": {
    containers: [{ key: "jerigen", label: "Jerigen utuh", size: 2960 }],
    base: "gr",
    tare: 90,
    looseLabel: "Angka timbangan jerigen kebuka, termasuk jerigen (gr)",
  },
  Mascarpone: {
    containers: [{ key: "pack", label: "Pack utuh", size: 2000 }],
    base: "gr",
    looseLabel: "Sisa eceran (gr)",
  },
  "Otten Premium Blend": {
    containers: [{ key: "pack", label: "Pack utuh", size: 1000 }],
    base: "gr",
    looseLabel: "Sisa eceran (gr)",
  },
};

export function weeklyPackHint(rule: WeeklyPackRule): string {
  const parts = rule.containers.map((c) => {
    if (c.key === "dus") {
      const perPack = rule.containers.find((x) => x.key === "pack");
      if (perPack) return `1 dus = ${Math.round(c.size / perPack.size)} pack, 1 pack = ${formatIdNumber(perPack.size)} ${rule.base}`;
    }
    if (c.key === "pack" && rule.containers.some((x) => x.key === "dus")) return "";
    return `1 ${c.key} = ${formatIdNumber(c.size)} ${rule.base}`;
  });
  let hint = parts.filter(Boolean).join(", ");
  if (rule.tare) hint += `; jerigen kebuka: timbangan − ${rule.tare} ${rule.base}`;
  return hint;
}

export type WeeklyPackResult =
  | { ok: true; empty: true }
  | { ok: true; empty: false; total: number; breakdown: string }
  | { ok: false; error: string };

/** Convert intact container counts + loose remainder into a base-unit total. Blank fields count as 0. */
export function convertWeeklyPack(rule: WeeklyPackRule, draft: Record<string, string>): WeeklyPackResult {
  const values: Record<string, number> = {};
  let anyFilled = false;
  for (const c of rule.containers) {
    const raw = (draft[c.key] ?? "").trim();
    if (raw !== "") anyFilled = true;
    const n = parseOptionalInteger(raw);
    if (n == null) return { ok: false, error: "Jumlah utuh harus angka bulat 0 atau lebih." };
    values[c.key] = n;
  }
  const looseRaw = (draft.loose ?? "").trim();
  if (looseRaw !== "") anyFilled = true;
  const loose = parseOptionalDecimal(looseRaw);
  if (loose == null) return { ok: false, error: "Sisa eceran harus angka 0 atau lebih." };
  if (!anyFilled) return { ok: true, empty: true };

  let looseNet = loose;
  if (rule.tare && looseRaw !== "") {
    if (loose < rule.tare) {
      return { ok: false, error: `Angka timbangan jerigen kebuka minimal ${rule.tare} ${rule.base} (berat jerigen kosong).` };
    }
    looseNet = Math.round((loose - rule.tare) * 1000) / 1000;
  }
  let total = looseNet;
  const parts: string[] = [];
  for (const c of rule.containers) {
    total += values[c.key] * c.size;
    if (values[c.key] > 0) parts.push(`${values[c.key]} ${c.key}`);
  }
  if (rule.tare && looseRaw !== "") {
    parts.push(`${formatIdNumber(looseNet)} ${rule.base} (timbangan ${formatIdNumber(loose)} − ${rule.tare})`);
  } else if (loose > 0 || parts.length === 0) {
    parts.push(`${formatIdNumber(loose)} ${rule.base}`);
  }
  total = Math.round(total * 1000) / 1000;
  return { ok: true, empty: false, total, breakdown: `${parts.join(" + ")} = ${formatIdNumber(total)} ${rule.base}` };
}

export const SO_HARIAN_LABEL = "SO Harian";
export const SO_MINGGUAN_LABEL = "SO Mingguan (Selasa)";

export const MATCHA_ITEMS = [
  { key: "matcha_mori", label: "Matcha Mori" },
  { key: "matcha_hikari", label: "Matcha Hikari" },
] as const;

export const CUP_ITEMS = [
  { key: "cup_12oz_pcs", label: "Cup 12oz", unit: "pcs" },
  { key: "cup_22oz_pcs", label: "Cup 22oz", unit: "pcs" },
] as const;

export type ExtraItem = {
  name: string;
  qty: number;
  unit: ExtraUnit;
  /** SO Mingguan pack breakdown, e.g. "1 dus + 3 pack + 450 ml = 15.150 ml". */
  breakdown?: string;
};

export type MatchaCount = {
  packs: number;
  loose_grams: number;
  pack_size_grams: number;
  total_grams: number;
};

export type SoSubmission = {
  id: number;
  outlet: string;
  session: SessionId;
  session_label: string;
  reporter_name: string;
  telegram_user_id: string | null;
  matcha_mori: MatchaCount;
  matcha_hikari: MatchaCount;
  matcha_mori_gram: number;
  matcha_hikari_gram: number;
  cup_12oz_pcs: number;
  cup_22oz_pcs: number;
  extra_items: ExtraItem[];
  notes: string;
  created_at_wib: string;
  created_at_iso: string;
};

export function sessionLabel(session: string): string {
  return SESSIONS.find((item) => item.id === session)?.label ?? session;
}

export function isSoModeId(value: unknown): value is SoModeId {
  return value === "harian" || value === "mingguan";
}

export function modeFromSessionLabel(label: string | null | undefined): SoModeId | null {
  if (label === SO_MINGGUAN_LABEL) return "mingguan";
  if (label === SO_HARIAN_LABEL) return "harian";
  return null;
}

export function isIntegerUnit(unit: string): boolean {
  return unit === "pcs" || unit === "pack" || unit === "kaleng";
}

export const DEFAULT_SESSION: SessionId = "closing";

export function jakartaParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

export function formatWib(date = new Date()): string {
  const p = jakartaParts(date);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second} WIB`;
}

export function formatWibDisplay(date = new Date()): { date: string; time: string } {
  const p = jakartaParts(date);
  return {
    date: `${p.day}/${p.month}/${p.year}`,
    time: `${p.hour}:${p.minute}:${p.second} WIB`,
  };
}

export function parseDecimal(raw: string): number | null {
  const normalized = raw.trim().replace(/,/g, ".");
  if (normalized === "" || !/^\d+(\.\d+)?$/.test(normalized)) return null;
  if ((normalized.match(/\./g) ?? []).length > 1) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0 || value > 1_000_000) return null;
  return Math.round(value * 1000) / 1000;
}

export function parseInteger(raw: string): number | null {
  const normalized = raw.trim();
  if (!/^\d+$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isInteger(value) || value < 0 || value > 1_000_000) return null;
  return value;
}

export function parseOptionalInteger(raw: string): number | null {
  return raw.trim() === "" ? 0 : parseInteger(raw);
}

export function parseOptionalDecimal(raw: string): number | null {
  return raw.trim() === "" ? 0 : parseDecimal(raw);
}

export function matchaTotalGrams(packs: number, looseGrams: number): number {
  return Math.round((packs * MATCHA_PACK_SIZE_GRAMS + looseGrams) * 1000) / 1000;
}

export function makeMatchaCount(packs: number, looseGrams: number): MatchaCount {
  return {
    packs,
    loose_grams: looseGrams,
    pack_size_grams: MATCHA_PACK_SIZE_GRAMS,
    total_grams: matchaTotalGrams(packs, looseGrams),
  };
}

export function formatIdNumber(value: number, fractionDigits?: number): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: fractionDigits ?? 0,
    maximumFractionDigits: fractionDigits ?? 3,
  }).format(value);
}

export function formatMatchaTotal(totalGrams: number): string {
  return `${formatIdNumber(totalGrams)} gr (${formatIdNumber(totalGrams / 1000, 2)} kg)`;
}

export function formatMatchaBreakdown(count: MatchaCount): string {
  return `${formatIdNumber(count.total_grams)} gr (${count.packs} pack + ${formatIdNumber(count.loose_grams)} gr)`;
}

export function isSessionId(value: unknown): value is SessionId {
  return value === "opening" || value === "midday" || value === "closing";
}

export function isExtraUnit(value: unknown): value is ExtraUnit {
  return EXTRA_UNITS.includes(value as ExtraUnit);
}

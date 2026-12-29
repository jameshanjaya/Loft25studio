// Soto Oseng SO lists. Names and units must stay exactly like this: Sisca Opname
// (soto_miniapp.py) matches on these names.
export const SOTO_OUTLET_CODE = "SOTO";
export const SOTO_OUTLET_LABEL = "Soto Oseng";
export const SOTO_GROUP_LABEL = "Soto Ops";

export const SOTO_HARIAN_LABEL = "SO Harian";
export const SOTO_MINGGUAN_LABEL = "SO Mingguan (Senin)";

export type SotoUnit = "kg" | "pcs" | "dus" | "porsi" | "L" | "pack" | "botol";
export type SotoItem = { name: string; unit: SotoUnit };

export const SOTO_DAILY_ITEMS: readonly SotoItem[] = [
  { name: "Daging Soto", unit: "kg" },
  { name: "Tulang Bakut / tulang punggung", unit: "kg" },
  { name: "Ayam Paha", unit: "pcs" },
  { name: "Ayam Dada", unit: "pcs" },
  { name: "Telor", unit: "pcs" },
  { name: "Bakso Goreng", unit: "pcs" },
  { name: "Risol", unit: "pcs" },
];

export const SOTO_WEEKLY_ITEMS: readonly SotoItem[] = [
  { name: "Santan Kara", unit: "dus" },
  { name: "Tomat", unit: "kg" },
  { name: "Beras", unit: "kg" },
  { name: "Bumbu Soto", unit: "porsi" },
  { name: "Emping", unit: "kg" },
  { name: "Base Genep", unit: "kg" },
  { name: "Bawang Merah", unit: "kg" },
  { name: "Cabe Rawit Ijo", unit: "kg" },
  { name: "Jeruk Limo", unit: "kg" },
  { name: "Minyak Goreng", unit: "L" },
  { name: "Thinwall 650ml", unit: "pack" },
  { name: "Kecap Bango", unit: "pack" },
  { name: "Cup Sambel 35", unit: "pack" },
  { name: "Aqua", unit: "botol" },
  { name: "Badak", unit: "botol" },
  { name: "Mix Tea", unit: "pack" },
];

export const SOTO_MODES = [
  { id: "harian", toggle: "SO Harian (7)", title: "SO Harian", session_label: SOTO_HARIAN_LABEL, submit: "Kirim SO Harian" },
  {
    id: "mingguan",
    toggle: "SO Mingguan (16)",
    title: "SO Mingguan",
    session_label: SOTO_MINGGUAN_LABEL,
    submit: "Kirim SO Mingguan (16 Item)",
  },
] as const;

export type SotoModeId = (typeof SOTO_MODES)[number]["id"];

export function sotoItemsForMode(mode: SotoModeId): readonly SotoItem[] {
  return mode === "mingguan" ? SOTO_WEEKLY_ITEMS : SOTO_DAILY_ITEMS;
}

/** pcs, dus, porsi, pack, botol are whole numbers; kg and L may have decimals. */
export function isSotoIntegerUnit(unit: string): boolean {
  return unit === "pcs" || unit === "dus" || unit === "porsi" || unit === "pack" || unit === "botol";
}

export type SotoStartInfo = { outlet: "LOFT25" | "SOTO"; mode: "harian" | "mingguan" };

/**
 * Decide outlet + mode from the launch parameters.
 * Telegram start_param (startapp=... on the t.me direct link, or ?start= on t.me/<bot>?start=...):
 *   (none) | mingguan            -> Loft25 harian | mingguan   (unchanged)
 *   soto | soto_mingguan         -> Soto harian | mingguan
 * Browser query fallback: ?outlet=soto and ?mode=mingguan.
 */
export function detectOutletAndMode(input: {
  mode?: string | null;
  outlet?: string | null;
  startParams: (string | null | undefined)[];
}): SotoStartInfo {
  const starts = input.startParams.map((s) => (s ?? "").trim().toLowerCase()).filter(Boolean);
  const outletQ = (input.outlet ?? "").trim().toLowerCase();
  const modeQ = (input.mode ?? "").trim().toLowerCase();
  const soto = outletQ === "soto" || starts.some((s) => s === "soto" || s.startsWith("soto_"));
  const mingguan = modeQ === "mingguan" || starts.some((s) => s === "mingguan" || s === "soto_mingguan");
  return { outlet: soto ? "SOTO" : "LOFT25", mode: mingguan ? "mingguan" : "harian" };
}

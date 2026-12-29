export const STATUSES = ["KRITIS", "PERLU PO", "AMAN", "BELUM SO"] as const;

export type StockStatus = (typeof STATUSES)[number];

export type StockItemInput = {
  name: string;
  category?: string;
  unit: string;
  qty: number | null;
  incomingQty: number;
  threshold: number;
  consumption14dQty?: number | null;
  avgDailyQty?: number | null;
  forecast7dQty?: number | null;
  buffer3dQty?: number | null;
  targetStock?: number | null;
  rawNeedQty?: number | null;
  recommendedPoQty: number | null;
  recommendedPoIsWeeklyBaseline?: boolean;
  poReason: string;
  status?: StockStatus | null;
  orderPack?: number | null;
  orderPackLabel?: string | null;
};

export type StockItem = {
  name: string;
  unit: string;
  qty: number | null;
  incomingQty: number;
  threshold: number;
  consumption14dQty: number | null;
  avgDailyQty: number | null;
  forecast7dQty: number | null;
  buffer3dQty: number | null;
  targetStock: number | null;
  rawNeedQty: number | null;
  coverDays: number | null;
  recommendedPoQty: number | null;
  recommendedPoIsWeeklyBaseline: boolean;
  poReason: string;
  status: StockStatus;
  orderPack: number | null;
  orderPackLabel: string | null;
};

export const WEEKDAYS = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
] as const;

export type Weekday = (typeof WEEKDAYS)[number];

export type ShiftEntry = {
  name: string;
  fullName?: string | null;
  shiftLabel: string | null;
  jamMasuk: string | null;
  jamPulang?: string | null;
  notes?: string | null;
  dateLabel?: string | null;
  weekLabel?: string | null;
};

export function wibWeekday(date = new Date()): Weekday {
  const label = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
  }).format(date);
  const normalized = label.charAt(0).toUpperCase() + label.slice(1).toLowerCase();
  return (WEEKDAYS as readonly string[]).includes(normalized)
    ? (normalized as Weekday)
    : "Senin";
}

export function formatShiftRange(shift: ShiftEntry): string {
  if (!shift.jamMasuk || shift.jamMasuk === "OFF" || shift.shiftLabel === "OFF") {
    return "OFF";
  }
  if (shift.jamPulang) return `${shift.jamMasuk} – ${shift.jamPulang}`;
  return shift.jamMasuk;
}

export function computeStatus(qty: number | null, threshold: number): StockStatus {
  if (qty === null) return "BELUM SO";
  if (qty <= threshold * 0.5) return "KRITIS";
  if (qty <= threshold) return "PERLU PO";
  return "AMAN";
}

export function coverDays(qty: number | null, forecast7dQty: number | null): number | null {
  if (qty === null || forecast7dQty === null || forecast7dQty <= 0) return null;
  return qty / (forecast7dQty / 7);
}

export function computeForecastStatus(
  qty: number | null,
  threshold: number,
  forecast7dQty: number | null,
): StockStatus {
  if (qty === null) return "BELUM SO";
  if (forecast7dQty !== null && forecast7dQty > 0) {
    if (qty < forecast7dQty) return "KRITIS";
    if (qty - forecast7dQty <= threshold) return "PERLU PO";
    return "AMAN";
  }
  return computeStatus(qty, threshold);
}

export function recommendCountedPo(input: {
  qty: number | null;
  incomingQty: number;
  threshold: number;
  forecast7dQty: number | null;
  buffer3dQty: number | null;
  orderPack: number | null;
  orderPackLabel: string | null;
  unit: string;
}): { recommendedPoQty: number | null; poReason: string } | null {
  if (input.qty === null || input.forecast7dQty === null || input.forecast7dQty <= 0) {
    return null;
  }
  const buffer = input.buffer3dQty ?? 0;
  const target = Math.max(input.forecast7dQty + input.threshold, input.forecast7dQty + buffer);
  const available = input.qty + input.incomingQty;
  const need = Math.max(0, target - available);
  const pack = input.orderPack && input.orderPack > 0 ? input.orderPack : 1;
  const recommendedPoQty = need === 0 ? 0 : Math.ceil(need / pack) * pack;
  const status = computeForecastStatus(input.qty, input.threshold, input.forecast7dQty);
  const cover = coverDays(input.qty, input.forecast7dQty);
  const forecastLabel = formatQty(input.forecast7dQty, input.unit);
  const thresholdLabel = formatQty(input.threshold, input.unit);
  const poLabel = formatQty(recommendedPoQty, input.unit);
  const packNote =
    input.orderPackLabel && recommendedPoQty > 0
      ? ` (${Math.round(recommendedPoQty / pack)} ${input.orderPackLabel})`
      : "";
  const urgency =
    cover !== null && cover < 1
      ? "Habis hari ini. "
      : status === "KRITIS"
        ? "Sisa kritis. "
        : "";
  return {
    recommendedPoQty,
    poReason: `${urgency}Kebutuhan 7h ${forecastLabel}; target jaga threshold ${thresholdLabel} → PO ${poLabel}${packNote}`,
  };
}

export function defaultPoAdvice(
  qty: number | null,
  threshold: number,
  forecast7dQty: number | null = null,
  orderPack: number | null = null,
): { recommendedPoQty: number | null; poReason: string } {
  const status = computeForecastStatus(qty, threshold, forecast7dQty);
  if (status === "BELUM SO") {
    return { recommendedPoQty: null, poReason: "Menunggu SO awal & data POS" };
  }
  if (status === "AMAN") {
    return { recommendedPoQty: 0, poReason: "Stok masih di atas threshold PO" };
  }
  const pack = orderPack && orderPack > 0 ? orderPack : 1;
  const gap = Math.max(0, threshold - (qty ?? 0));
  const rawNeed = gap > 0 ? gap : pack;
  const recommendedPoQty = Math.ceil(rawNeed / pack) * pack;
  if (status === "KRITIS") {
    return {
      recommendedPoQty,
      poReason: "Tanpa data pemakaian. Sisa kritis vs threshold, isi sampai di atas threshold",
    };
  }
  return {
    recommendedPoQty,
    poReason: "Tanpa data pemakaian. Sisa di atau bawah threshold, PO mengikuti threshold",
  };
}

export function statusRank(status: StockStatus): number {
  switch (status) {
    case "KRITIS":
      return 0;
    case "PERLU PO":
      return 1;
    case "AMAN":
      return 2;
    case "BELUM SO":
      return 3;
  }
}

export function formatQty(value: number, unit: string): string {
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(value);
  return `${formatted} ${unit}`;
}

export function formatPoQty(value: number | null, unit: string, status: StockStatus): string {
  if (value === null || (status === "AMAN" && value === 0)) return "-";
  return formatQty(value, unit);
}

export function formatCoverDays(value: number | null): string {
  if (value === null) return "—";
  if (value < 1) return "Habis hari ini";
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(value);
  return `${formatted} hari`;
}

const WIB_MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  agt: 7,
  sep: 8,
  okt: 9,
  nov: 10,
  des: 11,
};

export function parseWibTimestamp(value: string): Date | null {
  const trimmed = value.trim();
  const display = trimmed.match(
    /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}),\s+(\d{2})[.:](\d{2})\s+WIB$/i,
  );
  if (display) {
    const month = WIB_MONTHS[display[2].slice(0, 3).toLowerCase()];
    if (month === undefined) return null;
    const iso = `${display[3]}-${String(month + 1).padStart(2, "0")}-${display[1].padStart(2, "0")}T${display[4]}:${display[5]}:00+07:00`;
    const parsed = new Date(iso);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const plain = new Date(trimmed);
  if (!Number.isNaN(plain.getTime())) return plain;
  const wibGuess = new Date(trimmed.replace(" WIB", "+07:00").replace(" ", "T"));
  return Number.isNaN(wibGuess.getTime()) ? null : wibGuess;
}

export function formatWib(date: Date): string {
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted} WIB`;
}

export function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function needsPo(status: StockStatus): boolean {
  return status === "KRITIS" || status === "PERLU PO";
}

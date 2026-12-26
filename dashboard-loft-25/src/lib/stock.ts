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
  storedStatus?: string | null,
): StockStatus {
  if (qty === null) return "BELUM SO";
  if (storedStatus && (STATUSES as readonly string[]).includes(storedStatus)) {
    return storedStatus as StockStatus;
  }
  if (forecast7dQty !== null && forecast7dQty > 0) {
    if (qty < forecast7dQty) return "KRITIS";
    if (qty - forecast7dQty <= threshold) return "PERLU PO";
    return "AMAN";
  }
  return computeStatus(qty, threshold);
}

export function defaultPoAdvice(
  qty: number | null,
  threshold: number,
  forecast7dQty: number | null = null,
): { recommendedPoQty: number | null; poReason: string } {
  const status = computeForecastStatus(qty, threshold, forecast7dQty);
  if (status === "BELUM SO") {
    return { recommendedPoQty: null, poReason: "Menunggu SO awal & data POS" };
  }
  if (status === "AMAN") {
    return { recommendedPoQty: 0, poReason: "Stok masih di atas threshold PO" };
  }
  const gap = Math.max(0, threshold - (qty ?? 0));
  if (status === "KRITIS") {
    return {
      recommendedPoQty: gap,
      poReason: "Sisa kritis, isi sampai threshold PO",
    };
  }
  return {
    recommendedPoQty: gap,
    poReason: "Sisa sudah di atau bawah threshold PO",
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
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(value);
  return `${formatted} hari`;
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

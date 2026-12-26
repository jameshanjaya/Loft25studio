export const STATUSES = ["KRITIS", "PERLU PO", "AMAN", "BELUM SO"] as const;

export type StockStatus = (typeof STATUSES)[number];

export type StockItemInput = {
  name: string;
  category?: string;
  unit: string;
  qty: number | null;
  incomingQty: number;
  threshold: number;
  recommendedPoQty: number | null;
  poReason: string;
};

export type StockItem = {
  name: string;
  unit: string;
  qty: number | null;
  incomingQty: number;
  threshold: number;
  recommendedPoQty: number | null;
  poReason: string;
  status: StockStatus;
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

export function defaultPoAdvice(
  qty: number | null,
  threshold: number,
): { recommendedPoQty: number | null; poReason: string } {
  const status = computeStatus(qty, threshold);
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
  if (status === "AMAN" || status === "BELUM SO" || value === null) return "-";
  return formatQty(value, unit);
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

export const STATUSES = ["KRITIS", "PERLU PO", "AMAN", "DATA KURANG", "BELUM SO"] as const;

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
  avgDailyOktDesQty?: number | null;
  avgDailyDesQty?: number | null;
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
  avgDailyOktDesQty: number | null;
  avgDailyDesQty: number | null;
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
  sortOrder: number;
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

export function coverDaysFromDaily(qty: number | null, avgDailyQty: number | null): number | null {
  if (qty === null || avgDailyQty === null || avgDailyQty <= 0) return null;
  return qty / avgDailyQty;
}

const LEAD_DAYS = 3;
const ORDER_MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const ORDER_WEEKDAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

type Ymd = { y: number; m: number; d: number };

export type OrderPlan = {
  orderDayLabel: string;
  arrivalLabel: string;
  followingOrderLabel: string;
  followingArrivalLabel: string;
  daysUntilArrival: number;
  daysUntilFollowingArrival: number;
  summary: string;
};

function wibYmd(date = new Date()): Ymd {
  const text = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const [y, m, d] = text.split("-").map(Number);
  return { y, m, d };
}

function utcNoon(ymd: Ymd): Date {
  return new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d, 12));
}

function addDays(ymd: Ymd, days: number): Ymd {
  const next = new Date(utcNoon(ymd).getTime() + days * 86_400_000);
  return { y: next.getUTCFullYear(), m: next.getUTCMonth() + 1, d: next.getUTCDate() };
}

function weekdayIndex(ymd: Ymd): number {
  return utcNoon(ymd).getUTCDay();
}

function daysBetween(from: Ymd, to: Ymd): number {
  return Math.round((utcNoon(to).getTime() - utcNoon(from).getTime()) / 86_400_000);
}

function formatOrderDate(ymd: Ymd): string {
  return `${ORDER_WEEKDAYS[weekdayIndex(ymd)]} ${ymd.d} ${ORDER_MONTHS[ymd.m - 1]}`;
}

function isOrderDay(ymd: Ymd): boolean {
  const day = weekdayIndex(ymd);
  return day === 1 || day === 4;
}

export function orderPlan(now = new Date()): OrderPlan {
  const today = wibYmd(now);
  let order = today;
  if (!isOrderDay(today)) {
    for (let step = 1; step <= 7; step += 1) {
      const candidate = addDays(today, step);
      if (isOrderDay(candidate)) {
        order = candidate;
        break;
      }
    }
  }
  const arrival = addDays(order, LEAD_DAYS);
  const followingOrder = addDays(order, weekdayIndex(order) === 1 ? 3 : 4);
  const followingArrival = addDays(followingOrder, LEAD_DAYS);
  const orderDayLabel = formatOrderDate(order);
  const arrivalLabel = formatOrderDate(arrival);
  const followingOrderLabel = formatOrderDate(followingOrder);
  const followingArrivalLabel = formatOrderDate(followingArrival);
  return {
    orderDayLabel,
    arrivalLabel,
    followingOrderLabel,
    followingArrivalLabel,
    daysUntilArrival: daysBetween(today, arrival),
    daysUntilFollowingArrival: daysBetween(today, followingArrival),
    summary: `Order ${orderDayLabel}, datang paling lambat ${arrivalLabel}; harus cukup s/d PO ${followingOrderLabel} datang ${followingArrivalLabel}`,
  };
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

export const CUP_MIN_ORDER_QTY = 500;

export type PurchasePack = {
  size: number;
  unitLabel: "pack" | "dus" | "botol" | "jerigen" | "pcs";
  dusPacks?: number;
};

export const PURCHASE_PACKS: Record<string, PurchasePack> = {
  "Matcha Mori": { size: 500, unitLabel: "pack" },
  "Matcha Hikari": { size: 500, unitLabel: "pack" },
  "Cup 12oz": { size: 500, unitLabel: "pcs" },
  "Cup 22oz": { size: 500, unitLabel: "pcs" },
  "Susu UHT Greenfields": { size: 980, unitLabel: "pack", dusPacks: 12 },
  Oatside: { size: 980, unitLabel: "pack", dusPacks: 6 },
  Crimeria: { size: 980, unitLabel: "pack" },
  "Milac Whipping Cream": { size: 980, unitLabel: "pack" },
  "Pistachio Paste": { size: 980, unitLabel: "pack" },
  "Pistachio Delifru": { size: 980, unitLabel: "botol" },
  "Ube Powder": { size: 980, unitLabel: "pack" },
  "Ube Puree": { size: 980, unitLabel: "botol" },
  "Lady Finger": { size: 24, unitLabel: "pack" },
  "Sugar Syrup": { size: 2870, unitLabel: "jerigen" },
  "Corn Flakes": { size: 275, unitLabel: "dus" },
  "Corn Powder": { size: 980, unitLabel: "pack" },
  "Corn Syrup": { size: 735, unitLabel: "botol" },
  Mascarpone: { size: 2000, unitLabel: "pack" },
  "Otten Premium Blend": { size: 1000, unitLabel: "pack" },
};

export function isCupItem(name: string): boolean {
  return name === "Cup 12oz" || name === "Cup 22oz";
}

export function purchasePack(name: string): PurchasePack | null {
  return PURCHASE_PACKS[name] ?? null;
}

export function formatPurchasePo(name: string, qty: number, unit: string): string {
  if (isCupItem(name)) {
    return `${formatQty(qty, "pcs")} (min order 500)`;
  }
  const pack = purchasePack(name);
  if (!pack || pack.size <= 0) return formatQty(qty, unit);
  const count = Math.round(qty / pack.size);
  const qtyLabel = formatQty(qty, unit);
  if (pack.dusPacks && count >= pack.dusPacks) {
    const dus = Math.floor(count / pack.dusPacks);
    const rest = count % pack.dusPacks;
    const dusNote = rest === 0 ? `${dus} dus` : `${dus} dus + ${rest} pack`;
    return `${count} pack (${dusNote}) ≈ ${qtyLabel}`;
  }
  return `${count} ${pack.unitLabel} ≈ ${qtyLabel}`;
}

export function recommendOrderPo(input: {
  name: string;
  qty: number | null;
  incomingQty: number;
  avgDailyQty: number | null;
  orderPack: number | null;
  orderPackLabel: string | null;
  unit: string;
  plan: OrderPlan;
}): { recommendedPoQty: number; needQty: number; poReason: string; status: StockStatus } | null {
  if (input.qty === null || input.avgDailyQty === null || input.avgDailyQty <= 0) {
    return null;
  }
  const cup = isCupItem(input.name);
  const catalog = purchasePack(input.name);
  const needQty = input.avgDailyQty * input.plan.daysUntilFollowingArrival;
  const rawNeed = Math.max(0, needQty - input.qty - input.incomingQty);
  const pack = cup
    ? CUP_MIN_ORDER_QTY
    : catalog?.size ?? (input.orderPack && input.orderPack > 0 ? input.orderPack : 1);
  const recommendedPoQty = rawNeed === 0 ? 0 : Math.ceil(rawNeed / pack) * pack;
  const cover = coverDaysFromDaily(input.qty, input.avgDailyQty);
  const status: StockStatus =
    cover !== null && cover < input.plan.daysUntilArrival
      ? "KRITIS"
      : recommendedPoQty > 0
        ? "PERLU PO"
        : "AMAN";
  const urgency =
    cover !== null && cover < 1
      ? "Habis hari ini. "
      : status === "KRITIS"
        ? "Sisa habis sebelum barang datang. "
        : "";
  const cupNote = cup ? " min order 500." : "";
  const poLabel =
    recommendedPoQty > 0
      ? formatPurchasePo(input.name, recommendedPoQty, input.unit)
      : formatQty(0, input.unit);
  return {
    recommendedPoQty,
    needQty,
    status,
    poReason: `${urgency}${input.plan.summary}.${cupNote} Kebutuhan ${formatQty(needQty, input.unit)} → PO ${poLabel}`,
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
    case "DATA KURANG":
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

export function formatPoPacks(item: {
  name: string;
  unit: string;
  recommendedPoQty: number | null;
  status: StockStatus;
}): string | null {
  if (item.recommendedPoQty === null || item.recommendedPoQty <= 0) return null;
  if (item.status === "AMAN" && item.recommendedPoQty === 0) return null;
  return formatPurchasePo(item.name, item.recommendedPoQty, item.unit);
}

export function formatAvgDaily(value: number | null, unit: string): string {
  if (value === null) return "—";
  return `${formatQty(value, unit)}/hari`;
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

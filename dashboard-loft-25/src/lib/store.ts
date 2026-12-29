import { sql, withTransaction } from "@/lib/db";
import { PO_BASIS_NOTE, PO_USAGE_BASIS, basisIsDes, poUsageLabel } from "@/lib/poBasis";
import {
  computeForecastStatus,
  coverDaysFromDaily,
  defaultPoAdvice,
  formatQty,
  formatWib,
  orderPlan,
  purchasePack,
  recommendOrderPo,
  toNumber,
  type OrderPlan,
  type ShiftEntry,
  type StockItem,
  type StockItemInput,
} from "@/lib/stock";

type MetaRow = {
  updated_at: Date | string;
  pos_window_note: string | null;
};
type ItemRow = {
  name: string;
  category: string;
  unit: string;
  qty: string | number | null;
  incoming_qty: string | number | null;
  threshold: string | number;
  consumption_14d_qty: string | number | null;
  avg_daily_qty: string | number | null;
  avg_daily_okt_des_qty: string | number | null;
  avg_daily_des_qty: string | number | null;
  forecast_7d_qty: string | number | null;
  buffer_3d_qty: string | number | null;
  target_stock: string | number | null;
  raw_need_qty: string | number | null;
  recommended_po_qty: string | number | null;
  recommended_po_is_weekly_baseline: boolean | null;
  po_reason: string | null;
  status: string | null;
  order_pack: string | number | null;
  order_pack_label: string | null;
  sort_order: number;
};
type ShiftRow = {
  name: string;
  full_name: string | null;
  shift_label: string | null;
  jam_masuk: string | null;
  jam_pulang: string | null;
  notes: string | null;
  date_label: string | null;
  week_label: string | null;
};

const DEFAULT_POS_NOTE = PO_BASIS_NOTE;

const ITEM_COLUMNS = `name, category, unit, qty, incoming_qty, threshold,
            consumption_14d_qty, avg_daily_qty, avg_daily_okt_des_qty, avg_daily_des_qty, forecast_7d_qty, buffer_3d_qty,
            target_stock, raw_need_qty, recommended_po_qty, recommended_po_is_weekly_baseline,
            po_reason, status, order_pack, order_pack_label, sort_order`;

function selectedAvgDaily(row: ItemRow): number | null {
  const oktDes = toNumber(row.avg_daily_okt_des_qty) ?? toNumber(row.avg_daily_qty);
  const des = toNumber(row.avg_daily_des_qty);
  return basisIsDes() ? des : oktDes;
}

function basisPrefix(avgDailyQty: number | null, unit: string): string {
  if (avgDailyQty === null || avgDailyQty <= 0) return "Tanpa data pemakaian. ";
  return `${poUsageLabel()} ${formatQty(avgDailyQty, unit)}/hari. `;
}

function mapItem(row: ItemRow, plan: OrderPlan): StockItem {
  const qty = toNumber(row.qty);
  const threshold = toNumber(row.threshold) ?? 0;
  const incomingQty = toNumber(row.incoming_qty) ?? 0;
  const avgDailyOktDesQty = toNumber(row.avg_daily_okt_des_qty) ?? toNumber(row.avg_daily_qty);
  const avgDailyDesQty = toNumber(row.avg_daily_des_qty);
  const avgDailyQty = selectedAvgDaily(row);
  const counted = recommendOrderPo({
    name: row.name,
    qty,
    incomingQty,
    avgDailyQty,
    orderPack: toNumber(row.order_pack),
    orderPackLabel: row.order_pack_label,
    unit: row.unit,
    plan,
  });
  const catalogPack = purchasePack(row.name);
  const fallback = counted ?? defaultPoAdvice(qty, threshold, null, catalogPack?.size ?? toNumber(row.order_pack));
  const missingSo = qty === null;
  const status = missingSo ? "DATA KURANG" : (counted?.status ?? computeForecastStatus(qty, threshold, null));
  const recommendedPoQty = missingSo ? null : (counted?.recommendedPoQty ?? fallback.recommendedPoQty);
  const needQty =
    counted?.needQty ??
    (avgDailyQty !== null && avgDailyQty > 0 ? avgDailyQty * plan.daysUntilFollowingArrival : null);
  const missingNote =
    row.name === "Otten Premium Blend"
      ? " belum ada SO. DATA KURANG. Tidak termasuk Filter Coffee (bean TBD). Menunggu SO mingguan pertama."
      : " belum ada SO. DATA KURANG. Menunggu SO mingguan pertama.";
  const ottenNote =
    row.name === "Otten Premium Blend" ? ". Tidak termasuk Filter Coffee (bean TBD)." : "";
  const poReason = missingSo
    ? `${basisPrefix(avgDailyQty, row.unit)}${missingNote.trim()}`
    : `${basisPrefix(avgDailyQty, row.unit)}${counted?.poReason || fallback.poReason}${ottenNote}`;
  return {
    name: row.name,
    unit: row.unit,
    qty,
    incomingQty,
    threshold,
    consumption14dQty: toNumber(row.consumption_14d_qty),
    avgDailyQty,
    avgDailyOktDesQty,
    avgDailyDesQty,
    forecast7dQty: needQty,
    buffer3dQty: toNumber(row.buffer_3d_qty),
    targetStock: needQty,
    rawNeedQty:
      needQty === null || qty === null ? null : Math.max(0, needQty - qty - incomingQty),
    coverDays: coverDaysFromDaily(qty, avgDailyQty),
    recommendedPoQty,
    recommendedPoIsWeeklyBaseline: Boolean(row.recommended_po_is_weekly_baseline),
    poReason,
    status,
    orderPack: catalogPack?.size ?? toNumber(row.order_pack),
    orderPackLabel: row.order_pack_label,
    sortOrder: row.sort_order,
  };
}

function mapShift(row: ShiftRow): ShiftEntry {
  return {
    name: row.name,
    fullName: row.full_name,
    shiftLabel: row.shift_label,
    jamMasuk: row.jam_masuk,
    jamPulang: row.jam_pulang,
    notes: row.notes,
    dateLabel: row.date_label,
    weekLabel: row.week_label,
  };
}

export async function readStock(): Promise<{
  updatedAtWib: string;
  posWindowNote: string;
  poBasis: typeof PO_USAGE_BASIS;
  orderPlan: OrderPlan;
  items: StockItem[];
  shifts: ShiftEntry[];
}> {
  const meta = await sql<MetaRow>(
    "select updated_at, pos_window_note from stock_meta where id = 1",
  );
  const rows = await sql<ItemRow>(
    `select ${ITEM_COLUMNS}
     from stock_items order by sort_order asc, name asc`,
  );
  const shifts = await sql<ShiftRow>(
    `select name, full_name, shift_label, jam_masuk, jam_pulang, notes, date_label, week_label
     from staff_shifts order by sort_order asc, id asc`,
  );
  const updated = meta[0]?.updated_at ? new Date(meta[0].updated_at) : new Date();
  const plan = orderPlan();
  return {
    updatedAtWib: formatWib(updated),
    posWindowNote: PO_BASIS_NOTE,
    poBasis: PO_USAGE_BASIS,
    orderPlan: plan,
    items: rows.map((row) => mapItem(row, plan)),
    shifts: shifts.map(mapShift),
  };
}

export type SoRow = {
  name: string;
  qty: number | null;
  incomingQty?: number;
};

export async function applySoRows(rows: SoRow[], updatedAt?: Date): Promise<void> {
  await withTransaction(async (query) => {
    const posWindowNote = PO_BASIS_NOTE;
    const plan = orderPlan();
    for (const row of rows) {
      const existing = await query<ItemRow>(
        `select ${ITEM_COLUMNS}
         from stock_items where lower(name) = lower($1)`,
        [row.name],
      );
      const current = existing[0];
      if (!current) {
        throw new Error(`item tidak ditemukan: ${row.name}`);
      }
      const incomingQty = row.incomingQty ?? toNumber(current.incoming_qty) ?? 0;
      const mapped = mapItem(
        {
          ...current,
          qty: row.qty,
          incoming_qty: incomingQty,
        },
        plan,
      );
      await query(
        `update stock_items
         set qty = $2,
             incoming_qty = $3,
             recommended_po_qty = $4,
             recommended_po_is_weekly_baseline = $5,
             po_reason = $6,
             status = $7
         where lower(name) = lower($1)`,
        [
          current.name,
          row.qty,
          incomingQty,
          mapped.recommendedPoQty,
          mapped.qty === null,
          mapped.poReason,
          mapped.status,
        ],
      );
    }

    const nextUpdated = updatedAt ?? new Date();
    await query(
      `insert into stock_meta (id, updated_at, pos_window_note) values (1, $1, $2)
       on conflict (id) do update set updated_at = excluded.updated_at, pos_window_note = excluded.pos_window_note`,
      [nextUpdated.toISOString(), posWindowNote],
    );
  });
}

export async function applySync(input: {
  updatedAt?: Date;
  posWindowNote?: string;
  items?: StockItemInput[];
  shifts?: ShiftEntry[];
}): Promise<void> {
  await withTransaction(async (query) => {
    if (input.items) {
      await query("delete from stock_items");
      for (const [index, item] of input.items.entries()) {
        await query(
          `insert into stock_items
            (name, category, unit, qty, incoming_qty, threshold,
             consumption_14d_qty, avg_daily_qty, avg_daily_okt_des_qty, avg_daily_des_qty, forecast_7d_qty, buffer_3d_qty,
             target_stock, raw_need_qty, recommended_po_qty, recommended_po_is_weekly_baseline,
             po_reason, status, order_pack, order_pack_label, sort_order)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)`,
          [
            item.name,
            item.category ?? "",
            item.unit,
            item.qty,
            item.incomingQty,
            item.threshold,
            item.consumption14dQty ?? null,
            item.avgDailyQty ?? item.avgDailyOktDesQty ?? null,
            item.avgDailyOktDesQty ?? item.avgDailyQty ?? null,
            item.avgDailyDesQty ?? null,
            item.forecast7dQty ?? null,
            item.buffer3dQty ?? null,
            item.targetStock ?? null,
            item.rawNeedQty ?? null,
            item.recommendedPoQty,
            item.recommendedPoIsWeeklyBaseline ?? false,
            item.poReason,
            item.status ?? null,
            item.orderPack ?? null,
            item.orderPackLabel ?? null,
            index + 1,
          ],
        );
      }
    }

    if (input.shifts) {
      await query("delete from staff_shifts");
      for (const [index, shift] of input.shifts.entries()) {
        await query(
          `insert into staff_shifts
            (name, full_name, shift_label, jam_masuk, jam_pulang, notes, date_label, week_label, sort_order)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            shift.name,
            shift.fullName ?? null,
            shift.shiftLabel,
            shift.jamMasuk,
            shift.jamPulang ?? null,
            shift.notes ?? null,
            shift.dateLabel ?? null,
            shift.weekLabel ?? null,
            index + 1,
          ],
        );
      }
    }

    const current = await query<MetaRow>(
      "select updated_at, pos_window_note from stock_meta where id = 1",
    );
    const updatedAt = input.updatedAt ?? (current[0]?.updated_at ? new Date(current[0].updated_at) : new Date());
    const posWindowNote =
      input.posWindowNote ?? current[0]?.pos_window_note ?? DEFAULT_POS_NOTE;

    await query(
      `insert into stock_meta (id, updated_at, pos_window_note) values (1, $1, $2)
       on conflict (id) do update set updated_at = excluded.updated_at, pos_window_note = excluded.pos_window_note`,
      [updatedAt.toISOString(), posWindowNote],
    );
  });
}

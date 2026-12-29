update stock_items
set order_pack = 980, order_pack_label = 'pack 980 gr'
where name = 'Corn Powder';

insert into stock_items (
  name, category, unit, qty, incoming_qty, threshold,
  avg_daily_qty, avg_daily_okt_des_qty, avg_daily_des_qty,
  recommended_po_qty, recommended_po_is_weekly_baseline, po_reason,
  status, order_pack, order_pack_label, sort_order
)
values
  (
    'Mascarpone',
    'Dairy & Milk',
    'gr',
    null,
    0,
    2000,
    32.0,
    32.0,
    35.0,
    null,
    false,
    'belum ada SO. DATA KURANG. Menunggu SO mingguan pertama.',
    'DATA KURANG',
    2000,
    'pack 2.000 gr',
    18
  ),
  (
    'Otten Premium Blend',
    'Coffee',
    'gr',
    null,
    0,
    1000,
    74.0,
    74.0,
    82.7,
    null,
    false,
    'belum ada SO. DATA KURANG. Tidak termasuk Filter Coffee (bean TBD). Menunggu SO mingguan pertama.',
    'DATA KURANG',
    1000,
    'pack 1.000 gr',
    19
  )
on conflict (name) do update set
  category = excluded.category,
  unit = excluded.unit,
  threshold = excluded.threshold,
  avg_daily_qty = excluded.avg_daily_qty,
  avg_daily_okt_des_qty = excluded.avg_daily_okt_des_qty,
  avg_daily_des_qty = excluded.avg_daily_des_qty,
  order_pack = excluded.order_pack,
  order_pack_label = excluded.order_pack_label,
  sort_order = excluded.sort_order;

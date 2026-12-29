delete from stock_items where name = 'Cocoa Powder';

insert into stock_items (
  name, category, unit, qty, incoming_qty, threshold,
  recommended_po_qty, recommended_po_is_weekly_baseline, po_reason,
  status, order_pack, order_pack_label, sort_order
)
values (
  'Sugar Syrup',
  'Toppings & Flavor',
  'gr',
  null,
  0,
  2960,
  null,
  false,
  'Menunggu SO awal. Threshold 1 jerigen = 2.960 gr',
  'BELUM SO',
  2960,
  'jerigen 2.960 gr',
  14
)
on conflict (name) do update set
  category = excluded.category,
  unit = excluded.unit,
  threshold = excluded.threshold,
  order_pack = excluded.order_pack,
  order_pack_label = excluded.order_pack_label,
  sort_order = excluded.sort_order;

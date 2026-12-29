update stock_meta
set
  updated_at = timestamptz '2026-12-29 20:48:00+07',
  pos_window_note = 'SO Mingguan 29 Des (baseline)'
where id = 1;

update stock_items set qty = 2717, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Matcha Mori';
update stock_items set qty = 1042, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Matcha Hikari';
update stock_items set qty = 152, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Cup 12oz';
update stock_items set qty = 424, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Cup 22oz';
update stock_items set qty = 95402, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Susu UHT Greenfields';
update stock_items set qty = 45208, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Oatside';
update stock_items set qty = 15680, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Crimeria';
update stock_items set qty = 3920, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Milac Whipping Cream';
update stock_items set qty = 3962, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Pistachio Paste';
update stock_items set qty = 7731, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Pistachio Delifru';
update stock_items set qty = 5187, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Ube Powder';
update stock_items set qty = 9727, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Ube Puree';
update stock_items set qty = 24, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Lady Finger';
update stock_items set
  qty = 2960,
  incoming_qty = 0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Sisa sudah di atau bawah threshold PO',
  status = 'PERLU PO'
where name = 'Sugar Syrup';
update stock_items set qty = 167, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Corn Flakes';
update stock_items set qty = 1325, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Corn Powder';
update stock_items set qty = 2602, incoming_qty = 0, recommended_po_is_weekly_baseline = false where name = 'Corn Syrup';

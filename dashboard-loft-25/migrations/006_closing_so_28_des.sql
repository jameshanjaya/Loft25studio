update stock_meta
set updated_at = timestamptz '2026-12-28 22:12:00+07'
where id = 1;

update stock_items set
  qty = 147,
  incoming_qty = 0,
  recommended_po_qty = 4000,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Habis hari ini. Kebutuhan 7h 2.627,7 gr; target jaga threshold 1.000 gr → PO 4.000 gr (8 pack 500 gr)',
  status = 'KRITIS'
where name = 'Matcha Mori';

update stock_items set
  qty = 1078,
  incoming_qty = 0,
  recommended_po_qty = 500,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Kebutuhan 7h 267,7 gr; target jaga threshold 1.000 gr → PO 500 gr (1 pack 500 gr)',
  status = 'PERLU PO'
where name = 'Matcha Hikari';

update stock_items set
  qty = 221,
  incoming_qty = 0,
  recommended_po_qty = 400,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Sisa kritis. Kebutuhan 7h 295,6 pcs; target jaga threshold 300 pcs → PO 400 pcs (4 pack 100 pcs)',
  status = 'KRITIS'
where name = 'Cup 12oz';

update stock_items set
  qty = 478,
  incoming_qty = 0,
  recommended_po_qty = 200,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Kebutuhan 7h 377,8 pcs; target jaga threshold 300 pcs → PO 200 pcs (2 pack 100 pcs)',
  status = 'PERLU PO'
where name = 'Cup 22oz';

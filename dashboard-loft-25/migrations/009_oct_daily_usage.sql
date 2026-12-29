update stock_meta
set
  pos_window_note = 'Rata-rata harian 1 Okt–31 Okt, 31 hari. POS item hanya sampai 31 Okt; Nov–28 Des belum ada ekspor. GoFood/Grab tanpa qty item. Matcha signature & latte pakai resep oatmilk 40/60 ml. Stok SO 29 Des 20.48 WIB.'
where id = 1;

update stock_items set
  consumption_14d_qty = 6563.5,
  avg_daily_qty = 211.7,
  forecast_7d_qty = 1481.9,
  buffer_3d_qty = 635.1,
  target_stock = 2481.9,
  raw_need_qty = 0.0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 211.7 gr (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 1481.9 gr; target jaga threshold 1000 gr → PO 0 gr',
  status = 'AMAN'
where name = 'Matcha Mori';

update stock_items set
  consumption_14d_qty = 888.5,
  avg_daily_qty = 28.7,
  forecast_7d_qty = 200.9,
  buffer_3d_qty = 86.1,
  target_stock = 1200.9,
  raw_need_qty = 158.9,
  recommended_po_qty = 500,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 28.7 gr (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 200.9 gr; target jaga threshold 1000 gr → PO 500 gr',
  status = 'PERLU PO'
where name = 'Matcha Hikari';

update stock_items set
  consumption_14d_qty = 871,
  avg_daily_qty = 28.1,
  forecast_7d_qty = 196.7,
  buffer_3d_qty = 84.3,
  target_stock = 496.7,
  raw_need_qty = 344.7,
  recommended_po_qty = 400,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 28.1 pcs (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 196.7 pcs; target jaga threshold 300 pcs → PO 400 pcs',
  status = 'KRITIS'
where name = 'Cup 12oz';

update stock_items set
  consumption_14d_qty = 931,
  avg_daily_qty = 30.0,
  forecast_7d_qty = 210.0,
  buffer_3d_qty = 90.0,
  target_stock = 510.0,
  raw_need_qty = 86.0,
  recommended_po_qty = 100,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 30.0 pcs (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 210.0 pcs; target jaga threshold 300 pcs → PO 100 pcs',
  status = 'PERLU PO'
where name = 'Cup 22oz';

update stock_items set
  consumption_14d_qty = 147494.26,
  avg_daily_qty = 4757.9,
  forecast_7d_qty = 33305.3,
  buffer_3d_qty = 14273.7,
  target_stock = 47579.0,
  raw_need_qty = 0.0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 4757.9 ml (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 33305.3 ml; target jaga threshold 12000 ml → PO 0 ml',
  status = 'AMAN'
where name = 'Susu UHT Greenfields';

update stock_items set
  consumption_14d_qty = 152578.54,
  avg_daily_qty = 4921.9,
  forecast_7d_qty = 34453.3,
  buffer_3d_qty = 14765.7,
  target_stock = 49219.0,
  raw_need_qty = 4011.0,
  recommended_po_qty = 5000,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 4921.9 ml (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 34453.3 ml; target jaga threshold 12000 ml → PO 5000 ml',
  status = 'PERLU PO'
where name = 'Oatside';

update stock_items set
  consumption_14d_qty = 14201.91,
  avg_daily_qty = 458.1,
  forecast_7d_qty = 3206.7,
  buffer_3d_qty = 1374.3,
  target_stock = 7206.7,
  raw_need_qty = 0.0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 458.1 ml (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 3206.7 ml; target jaga threshold 4000 ml → PO 0 ml',
  status = 'AMAN'
where name = 'Crimeria';

update stock_items set
  consumption_14d_qty = 1861.2,
  avg_daily_qty = 60.0,
  forecast_7d_qty = 420.0,
  buffer_3d_qty = 180.0,
  target_stock = 2420.0,
  raw_need_qty = 0.0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 60.0 ml (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 420.0 ml; target jaga threshold 2000 ml → PO 0 ml',
  status = 'AMAN'
where name = 'Milac Whipping Cream';

update stock_items set
  consumption_14d_qty = 8700.67,
  avg_daily_qty = 280.7,
  forecast_7d_qty = 1964.9,
  buffer_3d_qty = 842.1,
  target_stock = 2964.9,
  raw_need_qty = 0.0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 280.7 gr (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 1964.9 gr; target jaga threshold 1000 gr → PO 0 gr',
  status = 'AMAN'
where name = 'Pistachio Paste';

update stock_items set
  consumption_14d_qty = 9038.17,
  avg_daily_qty = 291.6,
  forecast_7d_qty = 2041.2,
  buffer_3d_qty = 874.8,
  target_stock = 3041.2,
  raw_need_qty = 0.0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 291.6 gr (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 2041.2 gr; target jaga threshold 1000 gr → PO 0 gr',
  status = 'AMAN'
where name = 'Pistachio Delifru';

update stock_items set
  consumption_14d_qty = 917.0,
  avg_daily_qty = 29.6,
  forecast_7d_qty = 207.2,
  buffer_3d_qty = 88.8,
  target_stock = 807.2,
  raw_need_qty = 0.0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 29.6 gr (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 207.2 gr; target jaga threshold 600 gr → PO 0 gr',
  status = 'AMAN'
where name = 'Ube Powder';

update stock_items set
  consumption_14d_qty = 1421,
  avg_daily_qty = 45.8,
  forecast_7d_qty = 320.6,
  buffer_3d_qty = 137.4,
  target_stock = 1320.6,
  raw_need_qty = 0.0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 45.8 gr (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 320.6 gr; target jaga threshold 1000 gr → PO 0 gr',
  status = 'AMAN'
where name = 'Ube Puree';

update stock_items set
  consumption_14d_qty = 122.8,
  avg_daily_qty = 4.0,
  forecast_7d_qty = 28.0,
  buffer_3d_qty = 12.0,
  target_stock = 124.0,
  raw_need_qty = 100.0,
  recommended_po_qty = 120,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 4.0 pcs (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 28.0 pcs; target jaga threshold 96 pcs → PO 120 pcs',
  status = 'KRITIS'
where name = 'Lady Finger';

update stock_items set
  consumption_14d_qty = 6865,
  avg_daily_qty = 221.5,
  forecast_7d_qty = 1550.5,
  buffer_3d_qty = 664.5,
  target_stock = 4510.5,
  raw_need_qty = 1550.5,
  recommended_po_qty = 2960,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 221.5 gr (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 1550.5 gr; target jaga threshold 2960 gr → PO 2960 gr',
  status = 'PERLU PO'
where name = 'Sugar Syrup';

update stock_items set
  consumption_14d_qty = 1983.43,
  avg_daily_qty = 64.0,
  forecast_7d_qty = 448.0,
  buffer_3d_qty = 192.0,
  target_stock = 1448.0,
  raw_need_qty = 1281.0,
  recommended_po_qty = 1375,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 64.0 gr (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 448.0 gr; target jaga threshold 1000 gr → PO 1375 gr',
  status = 'KRITIS'
where name = 'Corn Flakes';

update stock_items set
  consumption_14d_qty = 2957.0,
  avg_daily_qty = 95.4,
  forecast_7d_qty = 667.8,
  buffer_3d_qty = 286.2,
  target_stock = 1667.8,
  raw_need_qty = 342.8,
  recommended_po_qty = 500,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 95.4 gr (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 667.8 gr; target jaga threshold 1000 gr → PO 500 gr',
  status = 'PERLU PO'
where name = 'Corn Powder';

update stock_items set
  consumption_14d_qty = 2957.0,
  avg_daily_qty = 95.4,
  forecast_7d_qty = 667.8,
  buffer_3d_qty = 286.2,
  target_stock = 1667.8,
  raw_need_qty = 0.0,
  recommended_po_qty = 0,
  recommended_po_is_weekly_baseline = false,
  po_reason = 'Rata-rata harian 95.4 ml (Rata-rata harian 1 Okt–31 Okt, 31 hari). Kebutuhan 7h 667.8 ml; target jaga threshold 1000 ml → PO 0 ml',
  status = 'AMAN'
where name = 'Corn Syrup';

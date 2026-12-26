alter table stock_items add column if not exists consumption_14d_qty numeric;
alter table stock_items add column if not exists avg_daily_qty numeric;
alter table stock_items add column if not exists forecast_7d_qty numeric;
alter table stock_items add column if not exists buffer_3d_qty numeric;
alter table stock_items add column if not exists target_stock numeric;
alter table stock_items add column if not exists raw_need_qty numeric;
alter table stock_items add column if not exists recommended_po_is_weekly_baseline boolean not null default false;
alter table stock_items add column if not exists order_pack numeric;
alter table stock_items add column if not exists order_pack_label text;
alter table stock_items add column if not exists status text;

update stock_meta
set
  updated_at = timestamptz '2026-12-27 01:00:00+07',
  pos_window_note = 'POS 13–26 Des 2026. Forecast Nataru 27 Des–2 Jan (+28% libur). Status ikut sisa vs kebutuhan 7 hari.'
where id = 1;

update stock_items set
  qty = 1487, incoming_qty = 0, threshold = 1000,
  consumption_14d_qty = 4444.5, avg_daily_qty = 256.6, forecast_7d_qty = 2627.7,
  buffer_3d_qty = 1126.2, target_stock = 3753.9, raw_need_qty = 2266.9,
  recommended_po_qty = 2500, recommended_po_is_weekly_baseline = false,
  po_reason = 'Kebutuhan 7h Nataru ~2.628 gr (+28% libur); target jaga threshold 1.000 gr → PO 2.500 gr (5 pack 500 gr)',
  status = 'KRITIS', order_pack = 500, order_pack_label = 'pack 500 gr'
where name = 'Matcha Mori';

update stock_items set
  qty = 1194, incoming_qty = 0, threshold = 1000,
  consumption_14d_qty = 452.8, avg_daily_qty = 26.1, forecast_7d_qty = 267.7,
  buffer_3d_qty = 114.7, target_stock = 1267.7, raw_need_qty = 73.7,
  recommended_po_qty = 500, recommended_po_is_weekly_baseline = false,
  po_reason = 'Kebutuhan 7h Nataru ~268 gr (+28% libur); target jaga threshold 1.000 gr → PO 500 gr (1 pack 500 gr)',
  status = 'PERLU PO', order_pack = 500, order_pack_label = 'pack 500 gr'
where name = 'Matcha Hikari';

update stock_items set
  qty = 322, incoming_qty = 0, threshold = 300,
  consumption_14d_qty = 500, avg_daily_qty = 28.9, forecast_7d_qty = 295.6,
  buffer_3d_qty = 126.7, target_stock = 595.6, raw_need_qty = 273.6,
  recommended_po_qty = 300, recommended_po_is_weekly_baseline = false,
  po_reason = 'Kebutuhan 7h Nataru ~296 pcs (+28% libur); target jaga threshold 300 pcs → PO 300 pcs (3 pack 100 pcs)',
  status = 'PERLU PO', order_pack = 100, order_pack_label = 'pack 100 pcs'
where name = 'Cup 12oz';

update stock_items set
  qty = 614, incoming_qty = 0, threshold = 300,
  consumption_14d_qty = 639, avg_daily_qty = 36.9, forecast_7d_qty = 377.8,
  buffer_3d_qty = 161.9, target_stock = 677.8, raw_need_qty = 63.8,
  recommended_po_qty = 100, recommended_po_is_weekly_baseline = false,
  po_reason = 'Kebutuhan 7h Nataru ~378 pcs (+28% libur); target jaga threshold 300 pcs → PO 100 pcs (1 pack 100 pcs)',
  status = 'PERLU PO', order_pack = 100, order_pack_label = 'pack 100 pcs'
where name = 'Cup 22oz';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 12000,
  consumption_14d_qty = 97046.8, avg_daily_qty = 5603.2, forecast_7d_qty = 57376.4,
  buffer_3d_qty = 24589.9, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 58000, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~57.376 ml (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 1000, order_pack_label = '1 L'
where name = 'Susu UHT Greenfields';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 12000,
  consumption_14d_qty = 90468.9, avg_daily_qty = 5223.4, forecast_7d_qty = 53487.4,
  buffer_3d_qty = 22923.2, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 54000, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~53.487 ml (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 1000, order_pack_label = '1 L'
where name = 'Oatside';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 1000,
  consumption_14d_qty = 6050.7, avg_daily_qty = 349.3, forecast_7d_qty = 3577.3,
  buffer_3d_qty = 1533.1, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 3860, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~3.577 gr (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 965, order_pack_label = 'pack 965 gr'
where name = 'Pistachio Paste';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 1000,
  consumption_14d_qty = 6275.7, avg_daily_qty = 362.3, forecast_7d_qty = 3710.3,
  buffer_3d_qty = 1590.1, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 3860, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~3.710 gr (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 965, order_pack_label = 'pack 965 gr'
where name = 'Pistachio Delifru';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 600,
  consumption_14d_qty = 646, avg_daily_qty = 37.3, forecast_7d_qty = 381.9,
  buffer_3d_qty = 163.7, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 500, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~382 gr (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 500, order_pack_label = '500 gr'
where name = 'Ube Powder';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 1000,
  consumption_14d_qty = 1005, avg_daily_qty = 58, forecast_7d_qty = 594.2,
  buffer_3d_qty = 254.6, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 965, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~594 gr (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 965, order_pack_label = 'pack 965 gr'
where name = 'Ube Puree';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 4000,
  consumption_14d_qty = 8765.7, avg_daily_qty = 506.1, forecast_7d_qty = 5182.5,
  buffer_3d_qty = 2221.1, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 5790, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~5.182 ml (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 965, order_pack_label = 'pack 965 ml'
where name = 'Crimeria';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 2000,
  consumption_14d_qty = 1105.6, avg_daily_qty = 63.8, forecast_7d_qty = 653.7,
  buffer_3d_qty = 280.1, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 965, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~654 ml (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 965, order_pack_label = 'pack 965 ml'
where name = 'Milac Whipping Cream';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 96,
  consumption_14d_qty = 73.1, avg_daily_qty = 4.2, forecast_7d_qty = 43.2,
  buffer_3d_qty = 18.5, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 48, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~43 pcs (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 24, order_pack_label = 'pack 24 pcs'
where name = 'Lady Finger';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 600,
  consumption_14d_qty = 12, avg_daily_qty = 0.7, forecast_7d_qty = 7.1,
  buffer_3d_qty = 3, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 100, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~7 gr (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 100, order_pack_label = '100 gr'
where name = 'Cocoa Powder';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 1000,
  consumption_14d_qty = 1374.9, avg_daily_qty = 79.4, forecast_7d_qty = 812.8,
  buffer_3d_qty = 348.4, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 825, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~813 gr (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 275, order_pack_label = 'pack 275 gr'
where name = 'Corn Flakes';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 1000,
  consumption_14d_qty = 2183, avg_daily_qty = 126, forecast_7d_qty = 1290.6,
  buffer_3d_qty = 553.1, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 1500, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~1.291 gr (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 500, order_pack_label = '500 gr'
where name = 'Corn Powder';

update stock_items set
  qty = null, incoming_qty = 0, threshold = 1000,
  consumption_14d_qty = 2183, avg_daily_qty = 126, forecast_7d_qty = 1290.6,
  buffer_3d_qty = 553.1, target_stock = null, raw_need_qty = null,
  recommended_po_qty = 1500, recommended_po_is_weekly_baseline = true,
  po_reason = 'Kebutuhan 7h Nataru ~1.291 ml (+28% libur) — tunggu SO fisik',
  status = 'BELUM SO', order_pack = 750, order_pack_label = 'botol 750 ml'
where name = 'Corn Syrup';

delete from staff_shifts;

insert into staff_shifts
  (name, full_name, shift_label, jam_masuk, jam_pulang, notes, date_label, week_label, sort_order)
values
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Senin', 'Jadwal Mingguan', 1),
  ('Tia', 'Mutiara Ramadhani', 'Closing', '11:30', '21:30', null, 'Selasa', 'Jadwal Mingguan', 2),
  ('Tia', 'Mutiara Ramadhani', 'OFF', 'OFF', null, 'Hari libur', 'Rabu', 'Jadwal Mingguan', 3),
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Kamis', 'Jadwal Mingguan', 4),
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Jumat', 'Jadwal Mingguan', 5),
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Sabtu', 'Jadwal Mingguan', 6),
  ('Tia', 'Mutiara Ramadhani', 'Opening', '08:30', '18:30', null, 'Minggu', 'Jadwal Mingguan', 7),
  ('Saski', 'Saski Anggita Putri', 'OFF', 'OFF', null, 'Hari libur', 'Senin', 'Jadwal Mingguan', 8),
  ('Saski', 'Saski Anggita Putri', 'Opening', '08:30', '18:30', null, 'Selasa', 'Jadwal Mingguan', 9),
  ('Saski', 'Saski Anggita Putri', 'Opening', '08:30', '18:30', null, 'Rabu', 'Jadwal Mingguan', 10),
  ('Saski', 'Saski Anggita Putri', 'Closing', '11:30', '21:30', null, 'Kamis', 'Jadwal Mingguan', 11),
  ('Saski', 'Saski Anggita Putri', 'Closing', '11:30', '21:30', null, 'Jumat', 'Jadwal Mingguan', 12),
  ('Saski', 'Saski Anggita Putri', 'Closing', '11:30', '21:30', null, 'Sabtu', 'Jadwal Mingguan', 13),
  ('Saski', 'Saski Anggita Putri', 'Closing', '11:30', '21:30', null, 'Minggu', 'Jadwal Mingguan', 14),
  ('Tara', 'Tara', 'Closing', '11:00', '21:30', null, 'Senin', 'Jadwal Mingguan', 15),
  ('Tara', 'Tara', 'OFF', 'OFF', null, 'Hari libur', 'Selasa', 'Jadwal Mingguan', 16),
  ('Tara', 'Tara', 'Closing', '12:00', '21:30', null, 'Rabu', 'Jadwal Mingguan', 17),
  ('Tara', 'Tara', 'Closing', '12:00', '21:30', null, 'Kamis', 'Jadwal Mingguan', 18),
  ('Tara', 'Tara', 'Closing', '12:00', '21:30', null, 'Jumat', 'Jadwal Mingguan', 19),
  ('Tara', 'Tara', 'Closing', '11:00', '21:30', null, 'Sabtu', 'Jadwal Mingguan', 20),
  ('Tara', 'Tara', 'Closing', '11:00', '21:30', null, 'Minggu', 'Jadwal Mingguan', 21);

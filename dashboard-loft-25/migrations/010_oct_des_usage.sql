alter table stock_items add column if not exists avg_daily_okt_des_qty numeric;
alter table stock_items add column if not exists avg_daily_des_qty numeric;

update stock_meta
set
  pos_window_note = 'Basis PO: rata-rata harian 1 Okt–29 Des (POS + online, resep terbaru). Teoritis, belum termasuk waste.'
where id = 1;

update stock_items set avg_daily_okt_des_qty = 274.81, avg_daily_des_qty = 330.71, avg_daily_qty = 274.81 where name = 'Matcha Mori';
update stock_items set avg_daily_okt_des_qty = 31.25, avg_daily_des_qty = 34.93, avg_daily_qty = 31.25 where name = 'Matcha Hikari';
update stock_items set avg_daily_okt_des_qty = 33.98, avg_daily_des_qty = 38.29, avg_daily_qty = 33.98, order_pack = 500, order_pack_label = 'min 500 pcs' where name = 'Cup 12oz';
update stock_items set avg_daily_okt_des_qty = 39.86, avg_daily_des_qty = 48.59, avg_daily_qty = 39.86, order_pack = 500, order_pack_label = 'min 500 pcs' where name = 'Cup 22oz';
update stock_items set avg_daily_okt_des_qty = 6221.72, avg_daily_des_qty = 7489.25, avg_daily_qty = 6221.72 where name = 'Susu UHT Greenfields';
update stock_items set avg_daily_okt_des_qty = 6183.87, avg_daily_des_qty = 7473.50, avg_daily_qty = 6183.87 where name = 'Oatside';
update stock_items set avg_daily_okt_des_qty = 362.89, avg_daily_des_qty = 443.30, avg_daily_qty = 362.89 where name = 'Pistachio Paste';
update stock_items set avg_daily_okt_des_qty = 379.12, avg_daily_des_qty = 467.54, avg_daily_qty = 379.12 where name = 'Pistachio Delifru';
update stock_items set avg_daily_okt_des_qty = 39.94, avg_daily_des_qty = 48.03, avg_daily_qty = 39.94 where name = 'Ube Powder';
update stock_items set avg_daily_okt_des_qty = 61.90, avg_daily_des_qty = 74.46, avg_daily_qty = 61.90 where name = 'Ube Puree';
update stock_items set avg_daily_okt_des_qty = 617.47, avg_daily_des_qty = 736.62, avg_daily_qty = 617.47 where name = 'Crimeria';
update stock_items set avg_daily_okt_des_qty = 82.46, avg_daily_des_qty = 110.42, avg_daily_qty = 82.46 where name = 'Milac Whipping Cream';
update stock_items set avg_daily_okt_des_qty = 5.45, avg_daily_des_qty = 7.31, avg_daily_qty = 5.45 where name = 'Lady Finger';
update stock_items set avg_daily_okt_des_qty = 81.72, avg_daily_des_qty = 93.41, avg_daily_qty = 81.72 where name = 'Corn Flakes';
update stock_items set avg_daily_okt_des_qty = 117.62, avg_daily_des_qty = 129.98, avg_daily_qty = 117.62 where name = 'Corn Powder';
update stock_items set avg_daily_okt_des_qty = 117.62, avg_daily_des_qty = 129.98, avg_daily_qty = 117.62 where name = 'Corn Syrup';
update stock_items set avg_daily_okt_des_qty = 199.89, avg_daily_des_qty = 244.25, avg_daily_qty = 199.89 where name = 'Sugar Syrup';

alter table stock_meta add column if not exists pos_window_note text;

update stock_meta
set pos_window_note = 'Menunggu data POS 14 hari. Rekomendasi PO sementara pakai selisih ke threshold.'
where id = 1 and (pos_window_note is null or pos_window_note = '');

alter table stock_items add column if not exists incoming_qty numeric not null default 0;
alter table stock_items add column if not exists recommended_po_qty numeric;
alter table stock_items add column if not exists po_reason text;

update stock_items
set incoming_qty = 0
where incoming_qty is null;

create table if not exists staff_shifts (
  id serial primary key,
  name text not null,
  shift_label text,
  jam_masuk text,
  notes text,
  date_label text,
  week_label text,
  sort_order integer not null default 0
);

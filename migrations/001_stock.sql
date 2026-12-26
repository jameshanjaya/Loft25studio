create table if not exists stock_meta (
  id integer primary key check (id = 1),
  updated_at timestamptz not null
);

create table if not exists stock_items (
  name text primary key,
  category text not null,
  unit text not null,
  qty numeric,
  threshold numeric not null,
  sort_order integer not null
);

insert into stock_meta (id, updated_at)
values (1, timestamptz '2026-12-26 22:28:00+07')
on conflict (id) do nothing;

insert into stock_items (name, category, unit, qty, threshold, sort_order) values
  ('Matcha Mori', 'Matcha', 'gr', 1487, 1000, 1),
  ('Matcha Hikari', 'Matcha', 'gr', 1194, 1000, 2),
  ('Cup 12oz', 'Packaging', 'pcs', 322, 300, 3),
  ('Cup 22oz', 'Packaging', 'pcs', 614, 300, 4),
  ('Susu UHT Greenfields', 'Dairy & Milk', 'ml', null, 12000, 5),
  ('Oatside', 'Dairy & Milk', 'ml', null, 12000, 6),
  ('Crimeria', 'Dairy & Milk', 'ml', null, 4000, 7),
  ('Milac Whipping Cream', 'Dairy & Milk', 'ml', null, 2000, 8),
  ('Pistachio Paste', 'Toppings & Flavor', 'gr', null, 1000, 9),
  ('Pistachio Delifru', 'Toppings & Flavor', 'gr', null, 1000, 10),
  ('Ube Powder', 'Toppings & Flavor', 'gr', null, 600, 11),
  ('Ube Puree', 'Toppings & Flavor', 'gr', null, 1000, 12),
  ('Lady Finger', 'Toppings & Flavor', 'pcs', null, 96, 13),
  ('Cocoa Powder', 'Toppings & Flavor', 'gr', null, 600, 14),
  ('Corn Flakes', 'Toppings & Flavor', 'gr', null, 1000, 15),
  ('Corn Powder', 'Toppings & Flavor', 'gr', null, 1000, 16),
  ('Corn Syrup', 'Toppings & Flavor', 'ml', null, 1000, 17)
on conflict (name) do nothing;

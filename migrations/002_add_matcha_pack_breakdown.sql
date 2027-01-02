alter table so_submissions add column if not exists matcha_mori_packs integer not null default 0;
alter table so_submissions add column if not exists matcha_mori_loose_grams numeric(12, 3) not null default 0;
alter table so_submissions add column if not exists matcha_hikari_packs integer not null default 0;
alter table so_submissions add column if not exists matcha_hikari_loose_grams numeric(12, 3) not null default 0;

update so_submissions
set matcha_mori_loose_grams = matcha_mori_gram
where matcha_mori_packs = 0
  and matcha_mori_loose_grams = 0
  and matcha_mori_gram > 0;

update so_submissions
set matcha_hikari_loose_grams = matcha_hikari_gram
where matcha_hikari_packs = 0
  and matcha_hikari_loose_grams = 0
  and matcha_hikari_gram > 0;

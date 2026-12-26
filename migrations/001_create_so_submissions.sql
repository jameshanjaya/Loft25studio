create table if not exists so_submissions (
  id bigserial primary key,
  outlet text not null,
  session text not null,
  reporter_name text not null,
  telegram_user_id text,
  matcha_mori_gram numeric(12, 3) not null,
  matcha_hikari_gram numeric(12, 3) not null,
  cup_12oz_pcs integer not null,
  cup_22oz_pcs integer not null,
  extra_items jsonb not null default '[]'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now(),
  created_at_iso text not null,
  created_at_wib text not null,
  constraint so_outlet_check check (outlet = 'LOFT25'),
  constraint so_session_check check (session in ('opening', 'midday', 'closing')),
  constraint so_mori_check check (matcha_mori_gram >= 0),
  constraint so_hikari_check check (matcha_hikari_gram >= 0),
  constraint so_cup12_check check (cup_12oz_pcs >= 0),
  constraint so_cup22_check check (cup_22oz_pcs >= 0)
);

create index if not exists so_submissions_id_idx on so_submissions (id);

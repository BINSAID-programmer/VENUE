-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists public.sponsors (
  id          text primary key,
  name        text not null,
  title       text not null default '',
  text        text not null default '',
  image_data  text not null default '',
  link_url    text not null default '',
  active      boolean not null default true,
  starts_at   text not null default '',
  ends_at     text not null default '',
  clicks      integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Row Level Security ON with no policies = the public/anon key can read and write nothing.
-- Only the VENUE server (service_role key, kept on Render) can access this table.
alter table public.sponsors enable row level security;

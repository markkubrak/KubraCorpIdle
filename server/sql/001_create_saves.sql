-- Cloud save slots for Kubra Corp Idle.

create table public.saves (
  id         bigint generated always as identity primary key,
  name       text        not null check (char_length(name) between 1 and 50),
  state      jsonb       not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at correct on every update without the API having to set it.
create extension if not exists moddatetime schema extensions;

create trigger saves_set_updated_at
  before update on public.saves
  for each row execute procedure extensions.moddatetime(updated_at);

-- RLS on with no policies: Supabase's public Data API returns nothing from this
-- table. The Express API uses the secret key, which bypasses RLS.
alter table public.saves enable row level security;

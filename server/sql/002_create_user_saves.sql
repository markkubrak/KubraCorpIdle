-- Project 5: cloud save slots that belong to a logged-in player.
-- Supabase dashboard: SQL Editor, New query, paste ALL of this, Run.
--
-- A new table, so the Project 4 `saves` table (and its live API) is untouched.
-- Reading is PRIVATE: a player sees only their own saves, and a visitor sees nothing.
-- Based on the class Track A template (track-a-rls.sql).

-- 1. The table. Same columns as `saves`, plus an owner.
create table public.user_saves (
  id         bigint      generated always as identity primary key,
  -- The owner. auth.uid() reads the user id from the caller's verified token,
  -- so a new row is stamped with whoever is logged in. No token, no id, and
  -- `not null` then refuses the insert. Deleting a user deletes their saves.
  user_id    uuid        not null default auth.uid()
                         references auth.users (id) on delete cascade,
  name       text        not null check (char_length(name) between 1 and 50),
  state      jsonb       not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Every query filters by owner, so index it.
create index user_saves_user_id_idx on public.user_saves (user_id);

-- Keep updated_at correct on every update (moddatetime was enabled in 001).
create trigger user_saves_set_updated_at
  before update on public.user_saves
  for each row execute procedure extensions.moddatetime(updated_at);

-- 2. Row Level Security: with it on, a request through the publishable key
--    only sees rows a policy allows. (The secret key bypasses RLS.)
alter table public.user_saves enable row level security;

-- 3. Table privileges for the two publishable-key roles:
--      anon          = publishable key, nobody logged in
--      authenticated = publishable key + a logged-in user's token
--    Start from nothing, then give back only what logged-in players need.
--    Visitors (anon) get nothing at all, because reading is private.
revoke all on public.user_saves from anon, authenticated;
grant select, insert, update, delete on public.user_saves to authenticated;

-- 4. The rules. One policy per action, all "owner only".
--    using      = which EXISTING rows you may see or touch
--    with check = what a NEW or CHANGED row is allowed to look like
--    (select auth.uid()) is auth.uid(), wrapped so Postgres runs it once per
--    query instead of once per row (Supabase's recommended speed trick).
--    Safe to run again: each policy is dropped first if it exists.

drop policy if exists "Players read their own saves" on public.user_saves;
create policy "Players read their own saves"
  on public.user_saves for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Players add their own saves" on public.user_saves;
create policy "Players add their own saves"
  on public.user_saves for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- `with check` too, so nobody can hand their save over to another user_id.
drop policy if exists "Players edit their own saves" on public.user_saves;
create policy "Players edit their own saves"
  on public.user_saves for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Players delete their own saves" on public.user_saves;
create policy "Players delete their own saves"
  on public.user_saves for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 5. Look at what you made: one row per policy (4 rows).
select policyname, cmd, roles from pg_policies where tablename = 'user_saves';

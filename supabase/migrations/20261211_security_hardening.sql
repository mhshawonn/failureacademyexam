-- Failure Academy Exam Arena: security hardening (self-contained, safe to re-run)
--
-- Run once in Supabase Dashboard → SQL Editor. It includes everything from
-- 20261210_section_access.sql, so running only this file is enough.
--
-- What it does:
--   1. exams: RLS on; anon has no access; a signed-in section account can
--      read ONLY its own section's published exam rows (section comes from
--      app_metadata in the verified JWT, which users cannot edit).
--   2. questions (incl. correct_answer), exam_questions, question_assets:
--      RLS on and no grants to anon/authenticated → server (service role) only.
--   3. No INSERT/UPDATE/DELETE for anon/authenticated on any app table.
--   4. Admin import function is not callable by anon/authenticated.
--   5. Future tables/functions in `public` are NOT auto-exposed to anon/authenticated.
--   6. A tiny server-only rate-limit store used by login and submission.
--
-- Nothing here deletes or changes exam/question data.

begin;

-- 1. exams -------------------------------------------------------------
alter table public.exams enable row level security;

do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'exams'
  loop
    execute format('drop policy if exists %I on public.exams', p.policyname);
  end loop;
end $$;

revoke all on public.exams from anon;
revoke all on public.exams from authenticated;
grant select on public.exams to authenticated;

create policy "section accounts read own published exams"
  on public.exams
  for select
  to authenticated
  using (
    is_published
    and (auth.jwt() -> 'app_metadata' ->> 'account_type') = 'section'
    and (
      (category::text = 'admission'
        and (auth.jwt() -> 'app_metadata' ->> 'section') in ('bup', 'varsity')
        and section = (auth.jwt() -> 'app_metadata' ->> 'section'))
      or
      (category::text in ('ssc', 'hsc')
        and category::text = (auth.jwt() -> 'app_metadata' ->> 'section'))
    )
  );

-- 2 + 3. questions, answer keys, links, assets: server only --------------
alter table public.questions enable row level security;
alter table public.exam_questions enable row level security;
alter table public.question_assets enable row level security;

do $$
declare p record;
begin
  for p in select tablename, policyname from pg_policies
           where schemaname = 'public' and tablename in ('questions', 'exam_questions', 'question_assets')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

revoke all on public.questions, public.exam_questions, public.question_assets from anon, authenticated;

-- 4. admin-only import function ----------------------------------------
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname = 'replace_exam_questions'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

-- 5. nothing new in `public` is exposed by default ---------------------
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- 6. rate limits (server only) -----------------------------------------
create table if not exists public.rate_limits (
  key text primary key,          -- sha-256 of "<scope>:<ip>[:<account>]", never a raw IP
  window_start timestamptz not null default now(),
  hits integer not null default 0
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Count one hit; returns the number of hits in the current window.
create or replace function public.rate_limit_hit(p_key text, p_window_seconds integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits;
end $$;

-- Read the hits in the current window without counting one.
create or replace function public.rate_limit_peek(p_key text, p_window_seconds integer)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select hits from public.rate_limits
                   where key = p_key and window_start >= now() - make_interval(secs => p_window_seconds)), 0);
$$;

revoke execute on function public.rate_limit_hit(text, integer) from public, anon, authenticated;
revoke execute on function public.rate_limit_peek(text, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer) to service_role;
grant execute on function public.rate_limit_peek(text, integer) to service_role;

commit;

-- Verify (optional): every app table should show rls_enabled = true and no anon/authenticated grants except SELECT on exams.
-- select c.relname, c.relrowsecurity as rls_enabled from pg_class c join pg_namespace n on n.oid = c.relnamespace
--  where n.nspname = 'public' and c.relkind = 'r' order by 1;
-- select table_name, grantee, privilege_type from information_schema.role_table_grants
--  where table_schema = 'public' and grantee in ('anon', 'authenticated') order by 1, 2;

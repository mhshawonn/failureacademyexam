-- Failure Academy Exam Arena: section-based access (defense in depth)
--
-- The app reads exam data only on the server with the service role, filtered
-- by the section in the verified session. These rules make the database
-- itself enforce the same boundary for any direct API access:
--   * anon (no login): no access to exam tables at all
--   * authenticated section accounts: may read ONLY their own section's
--     published exam rows (metadata), using the section in trusted
--     app_metadata of their JWT (users cannot edit app_metadata)
--   * questions, answer keys, exam/question links and assets: server only
--
-- Safe to re-run. Run it once in Supabase Dashboard → SQL Editor.

begin;

-- exams ----------------------------------------------------------------
alter table public.exams enable row level security;

-- Remove any earlier broad read policies on exams.
do $$
declare p record;
begin
  for p in select policyname from pg_policies
           where schemaname = 'public' and tablename = 'exams' and cmd in ('SELECT', 'ALL')
  loop
    execute format('drop policy if exists %I on public.exams', p.policyname);
  end loop;
end $$;

revoke all on public.exams from anon;
revoke insert, update, delete, truncate on public.exams from authenticated;
grant select on public.exams to authenticated;

create policy "section accounts read own published exams"
  on public.exams
  for select
  to authenticated
  using (
    is_published
    and (auth.jwt() -> 'app_metadata' ->> 'section') is not null
    and (
      (category::text = 'admission'
        and section = (auth.jwt() -> 'app_metadata' ->> 'section')
        and (auth.jwt() -> 'app_metadata' ->> 'section') in ('bup', 'varsity'))
      or
      (category::text in ('ssc', 'hsc')
        and category::text = (auth.jwt() -> 'app_metadata' ->> 'section'))
    )
  );

-- questions, answer keys, links, assets: never directly readable ------
alter table public.questions enable row level security;
alter table public.exam_questions enable row level security;
alter table public.question_assets enable row level security;
revoke all on public.questions, public.exam_questions, public.question_assets from anon, authenticated;

-- Admin-only function used by the exam importer.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname = 'replace_exam_questions'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

commit;

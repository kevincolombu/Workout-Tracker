-- Nightly copy of every tracker document, plus the old version of anything deleted. Only the owner can read them;
-- nothing outside the database can change them.
create table if not exists public.kb_backups (day date primary key, n integer not null, docs jsonb not null, made_at timestamptz not null default now());
create table if not exists public.kb_trash (key bigint generated always as identity primary key, coll text not null, id text not null, data jsonb not null, deleted_at timestamptz not null default now());
alter table public.kb_backups enable row level security;
alter table public.kb_trash enable row level security;
revoke all on public.kb_backups, public.kb_trash from anon, authenticated;
grant select on public.kb_backups, public.kb_trash to authenticated;
drop policy if exists "kb owner reads backups" on public.kb_backups;
create policy "kb owner reads backups" on public.kb_backups for select to authenticated using (public.kb_is_owner());
drop policy if exists "kb owner reads trash" on public.kb_trash;
create policy "kb owner reads trash" on public.kb_trash for select to authenticated using (public.kb_is_owner());

create or replace function public.kb_keep_deleted() returns trigger language plpgsql security definer set search_path to '' as $$
begin insert into public.kb_trash (coll, id, data) values (old.coll, old.id, old.data); return old; end $$;
drop trigger if exists kb_docs_keep_deleted on public.kb_docs;
create trigger kb_docs_keep_deleted before delete on public.kb_docs for each row execute function public.kb_keep_deleted();

create or replace function public.kb_backup_now() returns void language plpgsql security definer set search_path to '' as $$
declare d date := (now() at time zone 'Australia/Melbourne')::date;
begin
  insert into public.kb_backups (day, n, docs)
  select d, count(*), jsonb_agg(jsonb_build_object('coll', coll, 'id', id, 'data', data, 'updated_at', updated_at)) from public.kb_docs having count(*) > 0
  on conflict (day) do nothing;
  delete from public.kb_backups where day < d - 90;
  delete from public.kb_trash where deleted_at < now() - interval '90 days';
end $$;
revoke all on function public.kb_backup_now(), public.kb_keep_deleted() from public, anon, authenticated;

select cron.schedule('kb-nightly-backup', '0 16 * * *', 'select public.kb_backup_now()');
select public.kb_backup_now();

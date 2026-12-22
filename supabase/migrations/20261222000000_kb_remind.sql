-- Supplement reminders. Both tables are reachable only by the kb-remind function (service role):
-- row level security is on with no policies, so the site's public key can't read or write them.
create table public.kb_push (
  id text primary key,                       -- sha-256 of the push endpoint
  sub jsonb not null,                        -- browser push subscription
  state jsonb not null,                      -- {tz, slots:[{id,t,days,label}], done:{d,ids}}
  sent jsonb not null default '{}'::jsonb,   -- {"07:00":"2026-12-22"}: last day each time was sent
  updated_at timestamptz not null default now()
);
create table public.kb_push_keys (id int primary key default 1 check (id = 1), keys jsonb not null);
alter table public.kb_push enable row level security;
alter table public.kb_push_keys enable row level security;
revoke all on public.kb_push, public.kb_push_keys from anon, authenticated;

-- Claims one reminder time for one day, so overlapping runs can't send it twice.
create function public.kb_push_claim(p_id text, p_t text, p_day text) returns boolean
language sql security invoker set search_path = '' as $$
  with u as (
    update public.kb_push set sent = sent || jsonb_build_object(p_t, p_day)
    where id = p_id and sent ->> p_t is distinct from p_day returning 1)
  select exists (select 1 from u);
$$;
revoke all on function public.kb_push_claim(text, text, text) from public, anon, authenticated;
grant execute on function public.kb_push_claim(text, text, text) to service_role;

select cron.schedule('kb-remind', '* * * * *', $$
  select net.http_post(
    url := 'https://zhjloknhvohklfnouefy.supabase.co/functions/v1/kb-remind',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{"a":"tick"}'::jsonb)
$$);

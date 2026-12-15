-- ============================================================
--  JERKY MUNCH — connector support (Efraim's Claude)
--  Run once in Jerky's OWN Supabase project (jjcnzpicenrbxqrjqsnn).
--  Safe to re-run. Adds one function and one small table; changes no
--  existing table or row. Requires supabase-jerky-checks.sql first.
-- ============================================================

-- 1. Save a store entry atomically.
--    The app updates a store's totals and then writes its log notes as two
--    separate calls; if the second fails, totals and log disagree. This does
--    both in ONE transaction and REFUSES (rather than overwrite) when the
--    store is not exactly as the caller last saw it — e.g. Efraim edited it
--    in the app a moment ago, or the same confirmation is replayed.
--    Server-only: the service role may call it; signed-in browser users may not.
create or replace function jm_apply_entry(
  p_partner uuid, p_expect jsonb, p_patch jsonb, p_logs jsonb, p_delete_log uuid default null
) returns void language plpgsql security definer set search_path = public as $$
declare cur consignment_partners%rowtype; n_logs int;
begin
  select * into cur from consignment_partners where id = p_partner for update;
  if not found then raise exception 'store not found'; end if;
  select count(*) into n_logs from consignment_log where partner_id = p_partner;
  if coalesce(cur.sent,0)::numeric     is distinct from coalesce((p_expect->>'sent')::numeric,0)
  or coalesce(cur.paid,0)::numeric     is distinct from coalesce((p_expect->>'paid')::numeric,0)
  or coalesce(cur.returned,0)::numeric is distinct from coalesce((p_expect->>'returned')::numeric,0)
  or cur.counted                       is distinct from (p_expect->>'counted')::int
  or coalesce(cur.price,0)::numeric    is distinct from coalesce((p_expect->>'price')::numeric,0)
  or n_logs                            is distinct from (p_expect->>'log_count')::int then
    raise exception 'store changed since the plan; plan again';
  end if;
  if p_delete_log is not null then
    delete from consignment_log where id = p_delete_log and partner_id = p_partner;
    if not found then raise exception 'store changed since the plan; plan again'; end if;
  end if;
  update consignment_partners set
    sent          = case when p_patch ? 'sent'          then (p_patch->>'sent')::int           else sent end,
    paid          = case when p_patch ? 'paid'          then (p_patch->>'paid')::numeric       else paid end,
    returned      = case when p_patch ? 'returned'      then (p_patch->>'returned')::int       else returned end,
    counted       = case when p_patch ? 'counted'       then (p_patch->>'counted')::int        else counted end,
    counted_date  = case when p_patch ? 'counted_date'  then (p_patch->>'counted_date')::date  else counted_date end,
    price         = case when p_patch ? 'price'         then (p_patch->>'price')::numeric      else price end,
    restock       = case when p_patch ? 'restock'       then (p_patch->>'restock')             else restock end,
    delivery_mode = case when p_patch ? 'delivery_mode' then (p_patch->>'delivery_mode')       else delivery_mode end
  where id = p_partner;
  insert into consignment_log (partner_id, at, note)
    select p_partner, (l->>'at')::date, l->>'note' from jsonb_array_elements(coalesce(p_logs, '[]'::jsonb)) as l;
end $$;
revoke all on function jm_apply_entry(uuid, jsonb, jsonb, jsonb, uuid) from public, anon, authenticated;
grant execute on function jm_apply_entry(uuid, jsonb, jsonb, jsonb, uuid) to service_role;

-- 2. Small text settings for the connector (e.g. where the daily reminder
--    email goes). RLS on with NO policies: server-only, like the QBO tables.
create table if not exists connector_prefs (
  key        text primary key,
  value      text not null,
  updated_at timestamptz default now()
);
alter table connector_prefs enable row level security;

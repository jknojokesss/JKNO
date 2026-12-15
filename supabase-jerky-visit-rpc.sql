-- ============================================================
--  JERKY MUNCH — save a store visit atomically (for Efraim's Claude)
--  Run once in Jerky's OWN Supabase project. Safe to re-run. Adds one function.
--
--  The app updates a store's totals and then inserts its log notes as two
--  separate calls; if the second fails the totals and the log disagree. This
--  does both in ONE transaction, and refuses (instead of overwriting) if the
--  store's totals are not what the caller planned from — e.g. Efraim edited
--  the store in the app a moment ago. Callable only by the server (service
--  role), never by a signed-in browser user.
-- ============================================================
create or replace function jm_apply_visit(p_partner uuid, p_expect jsonb, p_patch jsonb, p_logs jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare cur consignment_partners%rowtype;
begin
  select * into cur from consignment_partners where id = p_partner for update;
  if not found then raise exception 'store not found'; end if;
  if coalesce(cur.sent,0)     is distinct from coalesce((p_expect->>'sent')::numeric,0)
  or coalesce(cur.paid,0)     is distinct from coalesce((p_expect->>'paid')::numeric,0)
  or coalesce(cur.returned,0) is distinct from coalesce((p_expect->>'returned')::numeric,0)
  or cur.counted              is distinct from (p_expect->>'counted')::int then
    raise exception 'store changed since the plan; plan again';
  end if;
  update consignment_partners set
    sent         = coalesce((p_patch->>'sent')::int, sent),
    paid         = coalesce((p_patch->>'paid')::numeric, paid),
    returned     = coalesce((p_patch->>'returned')::int, returned),
    counted      = case when p_patch ? 'counted'      then (p_patch->>'counted')::int      else counted end,
    counted_date = case when p_patch ? 'counted_date' then (p_patch->>'counted_date')::date else counted_date end
  where id = p_partner;
  insert into consignment_log (partner_id, at, note)
    select p_partner, (l->>'at')::date, l->>'note' from jsonb_array_elements(p_logs) as l;
end $$;
revoke all on function jm_apply_visit(uuid, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function jm_apply_visit(uuid, jsonb, jsonb, jsonb) to service_role;

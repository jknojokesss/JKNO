-- For Review snapshot for the WhatsApp bookkeeper. QuickBooks' bank feed is not
-- in the QuickBooks API, so a morning job copies each company's waiting bank
-- lines here and the bot answers from the copy. Service-role only.
create table if not exists wa_for_review (
  client text not null,
  feed_id text not null,
  account text,
  txn_date date,
  amount numeric,
  description text,
  suggested_category text,
  suggested_action text,
  primary key (client, feed_id)
);
create table if not exists wa_for_review_runs (
  client text primary key,
  refreshed_at timestamptz not null default now(),
  pending_count int not null default 0
);
alter table wa_for_review enable row level security;
alter table wa_for_review_runs enable row level security;

create or replace function wa_for_review_replace(p_client text, p_rows jsonb)
returns int language plpgsql set search_path = public as $$
declare n int;
begin
  if p_client is null or p_client = '' or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'client and a JSON array of rows are required';
  end if;
  delete from wa_for_review where client = p_client;
  insert into wa_for_review (client, feed_id, account, txn_date, amount, description, suggested_category, suggested_action)
  select p_client, r->>'id', r->>'account', (r->>'date')::date, (r->>'amount')::numeric,
         left(r->>'description', 300), left(r->>'category', 120), left(r->>'action', 40)
  from jsonb_array_elements(p_rows) r;
  get diagnostics n = row_count;
  insert into wa_for_review_runs (client, refreshed_at, pending_count) values (p_client, now(), n)
  on conflict (client) do update set refreshed_at = now(), pending_count = excluded.pending_count;
  return n;
end $$;
revoke all on function wa_for_review_replace(text, jsonb) from public, anon, authenticated;

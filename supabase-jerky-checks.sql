-- ============================================================
--  JERKY MUNCH — store pay-profiles + post-dated checks
--  Run once in Jerky's OWN Supabase project (jjcnzpicenrbxqrjqsnn), SQL editor.
--  Safe to re-run. Touches no existing table; only adds two.
--
--  store_profiles : per store — the name it pays under, how it pays, and how
--                   many days it usually takes (drives the "late" list).
--  store_checks   : post-dated checks that arrive by email and sit in a drawer
--                   until the date on the check (drives "deposit today").
--
--  Writes are owner-only (jm_role() from supabase-jerky-roles.sql). The
--  connector and the daily email use the service-role key server-side, so they
--  enforce ownership in code, not here.
-- ============================================================

create table if not exists store_profiles (
  partner_id   uuid primary key references consignment_partners(id) on delete cascade,
  payer_names  text[] default '{}',          -- names the money shows up under at the bank
  pay_method   text default '',              -- check / ACH / card / cash ...
  usual_days   int,                          -- usual days from invoice to payment
  notes        text default '',
  updated_at   timestamptz default now()
);

create table if not exists store_checks (
  id             uuid primary key default gen_random_uuid(),
  partner_id     uuid references consignment_partners(id) on delete set null,
  store_text     text default '',            -- name as written, if no store matched
  amount         numeric not null default 0,
  check_date     date not null,              -- the date to deposit on
  received_date  date default current_date,
  invoice_id     uuid references store_invoices(id) on delete set null,
  status         text not null default 'held' check (status in ('held','deposited','bounced')),
  deposited_date date,
  notes          text default '',
  created_at     timestamptz default now()
);

create index if not exists store_checks_due_idx on store_checks (status, check_date);

alter table store_profiles enable row level security;
alter table store_checks   enable row level security;

drop policy if exists sp_owner on store_profiles;
create policy sp_owner on store_profiles for all to authenticated
  using (jm_role() = 'owner') with check (jm_role() = 'owner');

drop policy if exists sc_owner on store_checks;
create policy sc_owner on store_checks for all to authenticated
  using (jm_role() = 'owner') with check (jm_role() = 'owner');

-- ============================================================
--  Done. Two new tables, nothing existing changed.
-- ============================================================

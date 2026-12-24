-- WhatsApp bookkeeper (handler 'books' in the whatsapp-webhook edge function).
-- Service-role only: RLS on, no policies, same as qbo_connections.

-- Which QuickBooks company (qbo_connections.client_slug) a 'books' number works on.
alter table public.wa_authorized_numbers add column if not exists books_client text;

-- One draft per phone, waiting for the owner's "yes". Claimed with delete…returning,
-- so a double "yes" can only run it once.
create table if not exists public.wa_pending (
  phone_e164 text primary key,
  id uuid not null,
  client text not null,
  summary text not null,
  steps jsonb not null,
  media jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
alter table public.wa_pending enable row level security;

-- What the bot saved in QuickBooks, so "undo" knows what it may remove.
create table if not exists public.wa_actions (
  id uuid primary key default gen_random_uuid(),
  phone_e164 text not null,
  client text not null,
  entity text not null,
  qbo_id text not null,
  summary text,
  pending_id uuid,
  created_at timestamptz not null default now(),
  undone_at timestamptz
);
create index if not exists wa_actions_phone_idx on public.wa_actions (phone_e164, client, created_at desc);
alter table public.wa_actions enable row level security;

-- 'owner' (default) or 'staff'. Staff may only hand in receipts and bills.
alter table public.wa_authorized_numbers add column if not exists books_role text not null default 'owner';

-- PDFs the bot sends back into the chat (short-lived signed links only).
insert into storage.buckets (id, name, public) values ('wa-out', 'wa-out', false) on conflict (id) do nothing;

-- Every company one phone may work on ("switch to Reydel"). books_client is the current one.
alter table public.wa_authorized_numbers add column if not exists books_clients text[];
-- 'whatsapp' or 'sms': how this number last wrote in, so the morning text goes out the same way.
alter table public.wa_authorized_numbers add column if not exists channel text not null default 'whatsapp';

-- The handler column only allowed the three read-only bots. Without this a
-- number can't be switched to the bookkeeper at all.
alter table wa_authorized_numbers drop constraint if exists wa_authorized_numbers_handler_check;
alter table wa_authorized_numbers add constraint wa_authorized_numbers_handler_check
  check (handler = any (array['reydel','mne','adar','books']));

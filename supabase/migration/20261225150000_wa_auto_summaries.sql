-- Automatic summaries over WhatsApp or SMS. Service-role only (RLS on, no policies).

-- Nobody is texted first until daily_summary is switched on for their number.
alter table public.wa_authorized_numbers add column if not exists daily_summary boolean not null default false;
-- They said "stop the morning summary" (either channel). Questions still work.
alter table public.wa_authorized_numbers add column if not exists summary_paused_at timestamptz;
-- They replied STOP to a text. Nothing goes out by SMS until they reply START.
alter table public.wa_authorized_numbers add column if not exists sms_opted_out_at timestamptz;
-- When they agreed to get texts. No automatic SMS without it.
alter table public.wa_authorized_numbers add column if not exists sms_consent_at timestamptz;
alter table public.wa_authorized_numbers add column if not exists sms_consent_note text;

-- Everything the business sends first goes through here; the wa-send edge
-- function (which holds the Twilio login) sends it. dedupe_key = never twice.
create table if not exists public.wa_outbox (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null default 'message' check (kind in ('message', 'twilio_check', 'template_create')),
  dedupe_key text unique,
  phone_e164 text,
  channel text check (channel in ('whatsapp', 'sms')),
  body text,
  template_vars jsonb,
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed', 'skipped')),
  how text,
  error text,
  result jsonb,
  twilio_sid text,
  delivery text,
  sent_at timestamptz,
  check (kind <> 'message' or (phone_e164 is not null and channel is not null and body is not null))
);
create index if not exists wa_outbox_status_idx on public.wa_outbox (status, created_at);
alter table public.wa_outbox enable row level security;

-- account_sid, wa_from, sms_from, summary_template_sid. No secrets here.
create table if not exists public.wa_settings (key text primary key, value text not null, updated_at timestamptz not null default now());
alter table public.wa_settings enable row level security;

-- Which way each message travelled. The 24-hour WhatsApp window counts WhatsApp only.
alter table public.wa_messages add column if not exists channel text not null default 'whatsapp';

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

// Sends what is waiting in wa_outbox through Twilio. This function already holds
// the Twilio login (project secret), so no key has to be copied anywhere else.
//
// The URL takes no input: calling it only works through rows that a service-role
// key put in wa_outbox (RLS on, no policies). So a stranger who calls it can't
// send, read or change anything; at most, a queued text goes out a bit sooner.
//
// kinds:
//   message          a text to one number in wa_authorized_numbers, and nobody else
//   twilio_check     read-only: which numbers, senders and templates the account has
//   template_create  makes the daily-summary WhatsApp template and submits it to Meta

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN") ?? "";
const MAX = 40;

async function settings(): Promise<Record<string, string>> {
  const { data, error } = await db.from("wa_settings").select("key,value");
  if (error) throw new Error("settings: " + error.message);
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
}

async function twilio(sid: string, url: string, init?: { form?: Record<string, string>; json?: unknown }) {
  const headers: Record<string, string> = { Authorization: "Basic " + btoa(`${sid}:${TOKEN}`) };
  let body: string | URLSearchParams | undefined;
  if (init?.form) body = new URLSearchParams(init.form);
  if (init?.json) { body = JSON.stringify(init.json); headers["Content-Type"] = "application/json"; }
  const r = await fetch(url, { method: body ? "POST" : "GET", headers, body, signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Twilio ${r.status}${j.code ? ` (${j.code})` : ""}: ${String(j.message ?? "").slice(0, 300)}`);
  return j;
}

type Row = { id: string; kind: string; phone_e164: string; channel: "whatsapp" | "sms"; body: string; template_vars: Record<string, string> | null };
type Outcome = { status: "sent" | "skipped"; how?: string; error?: string; twilio_sid?: string; result?: unknown };

async function sendMessage(row: Row, s: Record<string, string>): Promise<Outcome> {
  const { data: who, error } = await db.from("wa_authorized_numbers").select("*").eq("phone_e164", row.phone_e164).eq("active", true).maybeSingle();
  if (error) throw new Error("lookup: " + error.message);
  if (!who) return { status: "skipped", error: "not an active number" };
  const api = `https://api.twilio.com/2010-04-01/Accounts/${s.account_sid}/Messages.json`;
  const log = (body: string) => db.from("wa_messages").insert({ direction: "out", phone_e164: row.phone_e164, client_id: who.client_id, authorized: true, body, channel: row.channel });

  if (row.channel === "sms") {
    if (who.sms_opted_out_at) return { status: "skipped", error: "replied STOP" };
    if (!who.sms_consent_at) return { status: "skipped", error: "no SMS consent on record" };
    if (!s.sms_from) return { status: "skipped", error: "no SMS number set up yet" };
    const m = await twilio(s.account_sid, api, { form: { From: s.sms_from, To: row.phone_e164, Body: row.body.slice(0, 1500) } });
    await log(row.body);
    return { status: "sent", how: "sms", twilio_sid: m.sid };
  }

  if (!s.wa_from) return { status: "skipped", error: "no WhatsApp number set" };
  const addr = { From: `whatsapp:${s.wa_from}`, To: `whatsapp:${row.phone_e164}` };
  // WhatsApp allows a normal message only within 24 hours of their last one.
  // A text sent by SMS doesn't open that window, so only WhatsApp messages count.
  const since = new Date(Date.now() - 23.5 * 3600 * 1000).toISOString();
  const { data: recent } = await db.from("wa_messages").select("id").eq("phone_e164", row.phone_e164).eq("direction", "in").eq("channel", "whatsapp").gte("created_at", since).limit(1);
  if (recent?.length) {
    const m = await twilio(s.account_sid, api, { form: { ...addr, Body: row.body.slice(0, 1500) } });
    await log(row.body);
    return { status: "sent", how: "text", twilio_sid: m.sid };
  }
  if (!s.summary_template_sid || !row.template_vars) return { status: "skipped", error: "no chat in 24 hours and no approved template" };
  const m = await twilio(s.account_sid, api, { form: { ...addr, ContentSid: s.summary_template_sid, ContentVariables: JSON.stringify(row.template_vars) } });
  await log(Object.values(row.template_vars).join(": "));
  return { status: "sent", how: "template", twilio_sid: m.sid };
}

const last4 = (p: unknown) => String(p ?? "").slice(-4);
async function twilioCheck(s: Record<string, string>): Promise<Outcome> {
  const part = async (f: () => Promise<unknown>) => { try { return await f(); } catch (e) { return { error: e instanceof Error ? e.message : String(e) }; } };
  const base = `https://api.twilio.com/2010-04-01/Accounts/${s.account_sid}`;
  const [account, numbers, senders, templates, tollfree, outgoing] = await Promise.all([
    part(async () => { const a = await twilio(s.account_sid, `${base}.json`); return { status: a.status, type: a.type }; }),
    part(async () => (await twilio(s.account_sid, `${base}/IncomingPhoneNumbers.json?PageSize=50`)).incoming_phone_numbers.map((n: any) => ({ number: n.phone_number, capabilities: n.capabilities, sms_url: n.sms_url, service: n.sms_application_sid || null }))),
    part(async () => ((await twilio(s.account_sid, "https://messaging.twilio.com/v2/Channels/Senders?Channel=whatsapp&PageSize=20")).senders ?? []).map((x: any) => ({ sender: x.sender_id, status: x.status }))),
    part(async () => ((await twilio(s.account_sid, "https://content.twilio.com/v1/ContentAndApprovals?PageSize=50")).contents ?? []).map((c: any) => ({ sid: c.sid, name: c.friendly_name, approval: c.approval_requests }))),
    part(async () => ((await twilio(s.account_sid, "https://messaging.twilio.com/v1/Tollfree/Verifications?PageSize=20")).verifications ?? []).map((v: any) => ({ status: v.status, reason: v.rejection_reason }))),
    // how the bot's own recent texts went out: shows which number is the bot's
    part(async () => [...new Set(((await twilio(s.account_sid, `${base}/Messages.json?PageSize=50`)).messages ?? []).map((m: any) => `${m.direction === "inbound" ? `in to ${m.to}` : `out from ${m.from}`}`))].map((x) => (/^in to/.test(String(x)) || /^out from/.test(String(x)) ? x : last4(x)))),
  ]);
  return { status: "sent", how: "check", result: { account, numbers, senders, templates, tollfree, outgoing } };
}

const TEMPLATE = {
  friendly_name: "daily_account_summary",
  language: "en",
  variables: { "1": "Thursday, Dec 24", "2": "Came in: $4,210. Owed to you: $18,450, $3,120 of it late. Bills due this week: $2,600." },
  types: { "twilio/text": { body: "Here is the daily account summary you asked for, for {{1}}.\n\n{{2}}\n\nReply with any question about your numbers. To stop these, reply: stop the daily summary." } },
};
async function templateCreate(s: Record<string, string>): Promise<Outcome> {
  const made = await twilio(s.account_sid, "https://content.twilio.com/v1/Content", { json: TEMPLATE });
  const asked = await twilio(s.account_sid, `https://content.twilio.com/v1/Content/${made.sid}/ApprovalRequests/whatsapp`, { json: { name: TEMPLATE.friendly_name, category: "UTILITY" } });
  return { status: "sent", how: "template submitted", result: { content_sid: made.sid, approval: asked.status, category: asked.category } };
}

// Twilio accepting a text isn't the same as it arriving, so look back at recent ones.
async function followUp(s: Record<string, string>) {
  const { data } = await db.from("wa_outbox").select("id,twilio_sid,delivery").eq("status", "sent").eq("kind", "message").not("twilio_sid", "is", null)
    .or("delivery.is.null,delivery.in.(queued,sending,sent,accepted)").gte("sent_at", new Date(Date.now() - 2 * 86400000).toISOString()).limit(20);
  for (const r of data ?? []) {
    try {
      const m = await twilio(s.account_sid, `https://api.twilio.com/2010-04-01/Accounts/${s.account_sid}/Messages/${r.twilio_sid}.json`);
      await db.from("wa_outbox").update({ delivery: m.status, ...(m.error_code ? { error: `${m.error_code}: ${m.error_message ?? ""}`.slice(0, 300) } : {}) }).eq("id", r.id);
    } catch (e) { console.error("follow up", e instanceof Error ? e.message : e); }
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("ok");
  const out = { sent: 0, skipped: 0, failed: 0 };
  try {
    const s = await settings();
    if (!TOKEN || !s.account_sid) throw new Error("Twilio is not set up");
    await followUp(s);
    // A summary that sat for hours is stale news; don't send it late.
    await db.from("wa_outbox").update({ status: "skipped", error: "too old to send" }).eq("status", "queued").eq("kind", "message").lt("created_at", new Date(Date.now() - 3 * 3600 * 1000).toISOString());
    const { data: queue } = await db.from("wa_outbox").select("id").eq("status", "queued").order("created_at").limit(MAX);
    for (const q of queue ?? []) {
      // Claim it first. Two callers at once can't both get the row, and a crash
      // mid-send leaves it "sending": it is never tried again, so never doubled.
      const { data: got } = await db.from("wa_outbox").update({ status: "sending" }).eq("id", q.id).eq("status", "queued").select("*").maybeSingle();
      if (!got) continue;
      try {
        const o = got.kind === "twilio_check" ? await twilioCheck(s) : got.kind === "template_create" ? await templateCreate(s) : await sendMessage(got as Row, s);
        await db.from("wa_outbox").update({ ...o, sent_at: o.status === "sent" ? new Date().toISOString() : null }).eq("id", q.id);
        out[o.status]++;
      } catch (e) {
        await db.from("wa_outbox").update({ status: "failed", error: (e instanceof Error ? e.message : String(e)).slice(0, 500) }).eq("id", q.id);
        out.failed++;
      }
    }
    return Response.json(out);
  } catch (e) {
    console.error("wa-send", e instanceof Error ? e.message : e);
    return Response.json({ error: "could not run" }, { status: 500 });
  }
});

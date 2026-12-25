# whatsapp-webhook (Supabase edge function, main project)

The live WhatsApp bot (Twilio). Only `books.ts`, the bookkeeper handler, is kept
in this repo. The router `index.ts` also carries other clients' handlers and is
deployed from the Supabase project itself; it imports `./books.ts` and sends a
sender there when their `wa_authorized_numbers` row has `handler = 'books'` and
`books_client = '<qbo slug>'`.

QuickBooks reads and writes go through `/api/bot/books` (lib/botBooks.js), which
owns the tokens. Writes happen only after the owner replies "yes" to a read-back.

Env on the function: `ANTHROPIC_API_KEY`, `TWILIO_AUTH_TOKEN`, and for voice
notes `OPENAI_API_KEY` (or `ELEVENLABS_API_KEY`; `WA_STT=openai|elevenlabs`).
Optional: `WA_BOOKS_MODEL` (default claude-opus-5-5), `WA_BOOKS_EFFORT`,
`BOOKS_API_URL`. On Vercel: `BOT_BOOKS_CLIENTS` (default `jkno`).

## Add-ons for each business

`WA_PACKS` (edge function secret, JSON) maps a client to its app's door:

```json
{"jerky":{"url":"https://www.jknojokes.com/api/jerky/mcp","keyEnv":"JERKY_MCP_KEY"},
 "reydel":{"url":"https://reydel.jknojokes.com/api/bot/mcp","keyEnv":"REYDEL_BOT_KEY"},
 "lew":{"url":"https://<gowns domain>/api/bot/mcp","keyEnv":"GOWNS_BOT_KEY","name":"LEW Imports","only":true}}
```

Each key is set twice: on the edge function and in that app's Vercel project.
`"only": true` is for a business with no QuickBooks connection: its number gets
the app's tools and nothing else (`books_client` is still set to the slug).

Anything an add-on saves lands in that business's own app, so it shows in
their portal. A two-step tool's preview is parked in `wa_pending` as a draft
(`op: "pack"`); the confirm token never reaches the model and the owner's yes
is run by code, same as a QuickBooks draft.

## Plain text messages (SMS)

Same assistant, same answers. Point the SMS number's Messaging webhook (POST) at
this function's URL. `sms.ts` holds the SMS rules:

- Replies go out in plain characters. One emoji or curly quote more than doubles
  what a text costs.
- STOP, START and HELP are answered by Twilio itself. The bot only records them
  (`sms_opted_out_at`). Twilio also treats the single word "cancel" as STOP, so
  the bot never tells an SMS user to reply "cancel".
- A number we don't know gets one answer a day.
- `wa_authorized_numbers.channel` is how the person last wrote in, and summaries
  follow it. For someone who has never texted, set it to `sms` by hand.

## Automatic summaries

`/api/cron/wa-brief` (Vercel, 12:00 UTC) builds each summary in code
(`lib/waSummary.js`), puts it in `wa_outbox`, and wakes the `wa-send` edge
function, which sends it. The Twilio login stays in Supabase; Vercel needs no
Twilio keys. Per number, on `wa_authorized_numbers`:

- `daily_summary`: off by default. Switch it on only with JK's OK for that client.
- `sms_consent_at` and `sms_consent_note`: when and how they agreed. Required for
  automatic SMS.
- `summary_paused_at`: they wrote "stop the daily summary".

Nothing goes out on Shabbos or Yom Tov; Sunday's text covers Friday. Outside
WhatsApp's 24-hour window a summary uses the approved template
(`wa_settings.summary_template_sid`). `wa_settings` also holds `account_sid`,
`wa_from` and `sms_from`.

`GET /api/cron/wa-brief?dry=1&all=1` shows every text without sending any.
Tests: `node tests/unit/waTexting.mjs` (`WA_ROUTER=<index.ts>` adds the router).

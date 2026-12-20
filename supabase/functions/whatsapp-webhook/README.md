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

The same Twilio number can take ordinary texts: point the number's Messaging
webhook at this function too. Replies drop WhatsApp's `*bold*`. The router
remembers how each number last wrote in (`wa_authorized_numbers.channel`), and
the morning text goes out the same way; SMS has no 24-hour window, so it needs
no template (`TWILIO_SMS_FROM`, default the WhatsApp number). Photos arrive as
MMS on US numbers; voice notes do not exist on SMS. US carriers require the
number to be registered for business texting (A2P 10DLC) before SMS will deliver.

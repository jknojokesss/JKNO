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

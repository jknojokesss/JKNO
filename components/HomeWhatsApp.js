// Homepage section for the WhatsApp assistant that comes with bookkeeping.
//
// The offer is bookkeeping done by a person; the assistant is included, never
// sold on its own. Keep that order in the copy. The chat is drawn in CSS (no
// stock photo, no generated image) and uses made-up round numbers and no
// business names. Only claim what the bot does today: answers from the books,
// reads a photo of a receipt, bill or check, and saves after a yes.

import { CONTACT_PHONE } from '../lib/marketing'

const WHATSAPP_URL = 'https://wa.me/19175898455'

const Ticks = () => (
  <svg viewBox="0 0 16 11" aria-hidden="true">
    <path d="M1 6l3.2 3.3L11 1.5M6.5 8l1.3 1.3L15 1.5" fill="none" stroke="#53BDEB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const CHAT = [
  { from: 'me', text: 'What did I make this month?', time: '9:12 PM' },
  { from: 'bot', text: <>You made <b>$14,200 profit</b> this month on $52,800 in sales.</>, time: '9:12 PM' },
  { from: 'me', text: 'Who owes me money?', time: '9:13 PM' },
  { from: 'bot', text: <>3 customers owe you <b>$8,900</b>. The oldest invoice is 41 days late.</>, time: '9:13 PM' },
  { from: 'me', photo: true, time: '9:15 PM' },
  { from: 'bot', text: <>Gas, <b>$64.10</b>, paid today on the business card. Save it to your books?</>, time: '9:15 PM' },
  { from: 'me', text: 'Yes', time: '9:15 PM' },
  { from: 'bot', text: 'Saved.', time: '9:15 PM' },
]

const POINTS = [
  {
    title: 'Ask about your money',
    body: 'What did I make this month, who owes me, who do I owe. It answers from your own books in seconds, at any hour.',
  },
  {
    title: 'Send a picture',
    body: 'Snap a receipt, a bill or a check. It reads it back to you and saves it to your books when you say yes.',
  },
  {
    title: 'I still do the books',
    body: 'The assistant is how you reach your numbers. The bookkeeping behind them is done by me, and you can always call me.',
  },
]

export default function HomeWhatsApp() {
  return (
    <section className="m-jk-home__panel m-jk-home__panel--wa" id="whatsapp">
      <div className="m-jk-wa">
        <div className="m-jk-wa__copy">
          <p className="m-jk-story__kicker">Included with bookkeeping</p>
          <h2 className="m-jk-story__title">I do your books. You ask your questions on WhatsApp.</h2>
          <p className="m-jk-story__body">
            Every bookkeeping client gets a WhatsApp assistant. Text it the way you would text a person.
            No app to download and no login to remember.
          </p>
          <ul className="m-jk-wa__points">
            {POINTS.map((p) => (
              <li key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </li>
            ))}
          </ul>
          <div className="m-jk-wa__actions">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="m-jk-wa__btn">
              Message me on WhatsApp
            </a>
            <span className="m-jk-wa__num">{CONTACT_PHONE}</span>
          </div>
        </div>

        <div className="m-jk-wa__phone" role="img" aria-label="Sample WhatsApp chat: an owner asks what they made this month and who owes them money, then sends a receipt photo, and the assistant answers and saves it.">
          <div className="m-jk-wa__bar" aria-hidden="true">
            <span className="m-jk-wa__av">JK</span>
            <span>
              <span className="m-jk-wa__nm">JK Financials Assistant</span>
              <span className="m-jk-wa__st">Automated assistant</span>
            </span>
          </div>
          <div className="m-jk-wa__msgs" aria-hidden="true">
            {CHAT.map((m, i) => (
              <div key={i} className={`m-jk-wa__m m-jk-wa__m--${m.from}${m.photo ? ' m-jk-wa__m--photo' : ''}`}>
                {m.photo ? (
                  <span className="m-jk-wa__receipt">
                    <span className="m-jk-wa__receipt-head">RECEIPT</span>
                    <span className="m-jk-wa__receipt-line" />
                    <span className="m-jk-wa__receipt-line m-jk-wa__receipt-line--short" />
                    <span className="m-jk-wa__receipt-total"><span>TOTAL</span><span>$64.10</span></span>
                  </span>
                ) : (
                  <span>{m.text}</span>
                )}
                <span className="m-jk-wa__t">
                  {m.time}
                  {m.from === 'me' ? <Ticks /> : null}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

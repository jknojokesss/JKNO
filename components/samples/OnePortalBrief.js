// "Today" screen shared by the sample portals. It is the pitch in one view:
// the tools the business already runs feed one screen, each number says which
// tool it came from, the list of what needs the owner today is built by
// matching those tools to each other, the same answers come back on WhatsApp,
// and the totals agree with QuickBooks.
//
// Earlier passes on the samples only reworded labels, so every sample still
// opened on a bare table and a visitor had to guess what was connected. This
// is the screen that says it. Sample data is passed in by each page; nothing
// here is fetched.

const CSS = `
.opb{display:flex;flex-direction:column;gap:14px;margin-bottom:26px}
.opb *{box-sizing:border-box}
.opb-head{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap}
.opb-src{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.opb-nums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.opb-two{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:14px;align-items:start}
.opb-item{display:grid;grid-template-columns:104px minmax(0,1fr) auto;gap:12px;align-items:start;padding:13px 16px}
.opb-match{display:flex;align-items:center;justify-content:space-between;gap:10px 24px;flex-wrap:wrap}
@media(max-width:980px){
  .opb-src,.opb-nums{grid-template-columns:repeat(2,minmax(0,1fr))}
  .opb-two{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:560px){
  .opb-item{grid-template-columns:minmax(0,1fr) auto}
  .opb-item .opb-tag{grid-column:1 / -1;justify-self:start}
}
`

const WA_GREEN = '#0B7A4B'

export default function OnePortalBrief({ theme, date, title, sources, numbers, attention, chat, match }) {
  const { accent, ink, muted, border, head, mono, ui, good = '#1E7A4A', warn = '#B0281C', soft = '#F5F3EE' } = theme
  const card = { background: '#fff', border: `1px solid ${border}`, borderRadius: 8 }
  const eyebrow = { fontFamily: mono, fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: muted }
  const tag = {
    fontFamily: mono,
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: '0.04em',
    color: ink,
    background: soft,
    border: `1px solid ${border}`,
    borderRadius: 4,
    padding: '3px 7px',
    lineHeight: 1.3,
    textAlign: 'center',
  }

  return (
    <section className="opb" style={{ fontFamily: ui, color: ink }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="opb-head">
        <div>
          <div style={eyebrow}>{date}</div>
          <h2 style={{ fontFamily: head, fontSize: 24, fontWeight: 600, lineHeight: 1.2, marginTop: 4 }}>{title}</h2>
        </div>
        <div style={{ fontSize: 13, color: muted }}>Nobody typed any of this in.</div>
      </div>

      <div className="opb-src">
        {sources.map((s) => (
          <div key={s.name} style={{ ...card, padding: '12px 14px', borderTop: `3px solid ${accent}` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</span>
              <span style={{ fontFamily: mono, fontSize: 10, color: good, fontWeight: 600, whiteSpace: 'nowrap' }}>
                ● {s.synced}
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: muted, marginTop: 5, lineHeight: 1.4 }}>{s.detail}</div>
          </div>
        ))}
      </div>

      <div className="opb-nums">
        {numbers.map((n) => (
          <div key={n.label} style={{ ...card, padding: '14px 16px' }}>
            <div style={eyebrow}>{n.label}</div>
            <div
              style={{
                fontFamily: head,
                fontSize: 28,
                fontWeight: 700,
                lineHeight: 1.1,
                marginTop: 6,
                color: n.tone === 'good' ? good : n.tone === 'warn' ? warn : ink,
              }}
            >
              {n.value}
            </div>
            <div style={{ fontSize: 12, color: muted, marginTop: 6, lineHeight: 1.35 }}>{n.from}</div>
          </div>
        ))}
      </div>

      <div className="opb-two">
        <div style={{ ...card, overflow: 'hidden' }}>
          <div style={{ padding: '13px 16px', borderBottom: `1px solid ${border}`, display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
            <span style={{ fontFamily: head, fontSize: 17, fontWeight: 600 }}>Needs you today</span>
            <span style={{ fontSize: 12, color: muted }}>Found by matching one system against another</span>
          </div>
          {attention.map((a, i) => (
            <div key={a.text} className="opb-item" style={{ borderBottom: i < attention.length - 1 ? `1px solid ${border}` : 'none' }}>
              <span className="opb-tag" style={tag}>{a.from}</span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35 }}>{a.text}</div>
                <div style={{ fontSize: 12.5, color: muted, marginTop: 3, lineHeight: 1.45 }}>{a.why}</div>
              </div>
              <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 600, color: a.tone === 'warn' ? warn : ink, whiteSpace: 'nowrap', textAlign: 'right' }}>
                {a.amount}
              </div>
            </div>
          ))}
        </div>

        <div style={{ ...card, overflow: 'hidden' }}>
          <div style={{ padding: '13px 16px', borderBottom: `1px solid ${border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
            <span style={{ fontFamily: head, fontSize: 17, fontWeight: 600 }}>Or ask on WhatsApp</span>
            <span style={{ fontFamily: mono, fontSize: 10, color: muted }}>{chat.time}</span>
          </div>
          <div style={{ background: '#EFEAE2', padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ alignSelf: 'flex-end', maxWidth: '86%', background: '#D9FDD3', borderRadius: '10px 10px 2px 10px', padding: '8px 11px', fontSize: 13.5, lineHeight: 1.4, color: '#111B21' }}>
              {chat.q}
            </div>
            <div style={{ alignSelf: 'flex-start', maxWidth: '92%', background: '#fff', borderRadius: '10px 10px 10px 2px', padding: '9px 11px', fontSize: 13.5, lineHeight: 1.5, color: '#111B21' }}>
              {chat.a.map((line) => (
                <div key={line}>{line}</div>
              ))}
              <div style={{ fontSize: 11.5, color: WA_GREEN, fontWeight: 600, marginTop: 6 }}>{chat.source}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="opb-match" style={{ ...card, padding: '13px 16px', borderLeft: `3px solid ${good}` }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{match.title}</div>
          <div style={{ fontSize: 12.5, color: muted, marginTop: 2 }}>{match.note}</div>
        </div>
        <div style={{ display: 'flex', gap: '6px 22px', flexWrap: 'wrap', fontFamily: mono, fontSize: 13 }}>
          <span>
            <span style={{ color: muted }}>This screen </span>
            <b>{match.portal}</b>
          </span>
          <span>
            <span style={{ color: muted }}>QuickBooks </span>
            <b>{match.books}</b>
          </span>
          <span style={{ color: good, fontWeight: 600 }}>Match</span>
        </div>
      </div>
    </section>
  )
}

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
//
// Look: the navy portal from the homepage. No row of number boxes, no ruled
// table, no coloured edges. One big number with the rest as plain pairs, the
// tools as a line with green dots, the list as open rows, the chat as bare
// bubbles. The theme prop is still accepted from each page, but only its
// fonts are used, so every sample opens on the same screen.

const CSS = `
.opb{display:flex;flex-direction:column;gap:30px;margin-bottom:34px;color:#F3F6FB;font-feature-settings:'cv01','ss03','cv11';max-width:1080px}
.opb *{box-sizing:border-box}
.opb-date{font-size:var(--fs-m,13px);color:#94A2B8}
.opb h2{font-size:27px;font-weight:590;letter-spacing:-.025em;line-height:1.15;margin-top:6px;max-width:30ch}
.opb-src{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0 28px;border-top:1px solid #1D3350;border-bottom:1px solid #1D3350;padding:14px 0}
.opb-src b{display:flex;align-items:center;gap:8px;font-size:var(--fs-m2,13.5px);font-weight:560}
.opb-src i{width:6px;height:6px;border-radius:50%;background:#5FD39A;flex:none}
.opb-src em{font-style:normal;font-weight:400;color:#94A2B8;font-size:var(--fs-s2,12.5px);margin-left:auto;white-space:nowrap}
.opb-src span{display:block;font-size:var(--fs-s2,12.5px);color:#A6B5CA;line-height:1.45;margin-top:4px;padding-left:14px}
.opb-nums{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:20px 56px;align-items:end}
.opb-big small{display:block;font-size:var(--fs-m2,13.5px);color:#A6B5CA}
.opb-big strong{display:block;font-size:58px;font-weight:590;letter-spacing:-.035em;line-height:1;margin-top:8px;font-variant-numeric:tabular-nums}
.opb-big span{display:block;font-size:var(--fs-m,13px);color:#94A2B8;margin-top:10px}
.opb-pairs div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 20px;padding:9px 0;align-items:baseline}
.opb-pairs div+div{border-top:1px solid rgba(170,200,255,.08)}
.opb-pairs dt{font-size:14px;color:#D3DCE9}
.opb-pairs dd{font-size:17px;font-weight:590;letter-spacing:-.01em;font-variant-numeric:tabular-nums;text-align:right}
.opb-pairs small{grid-column:1 / -1;font-size:var(--fs-s2,12.5px);color:#94A2B8}
.opb-two{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:30px 56px;align-items:start}
.opb h3{font-size:15px;font-weight:590;letter-spacing:-.01em}
.opb-sub{font-size:var(--fs-s2,12.5px);color:#94A2B8;margin-top:3px}
.opb-item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 18px;padding:14px 0}
.opb-item+.opb-item{border-top:1px solid rgba(170,200,255,.08)}
.opb-item b{font-size:14.5px;font-weight:560;line-height:1.35}
.opb-item strong{font-size:14.5px;font-weight:590;white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}
.opb-item p{grid-column:1 / -1;font-size:var(--fs-m,13px);color:#A6B5CA;line-height:1.5;margin:0;max-width:62ch}
.opb-item small{grid-column:1 / -1;font-size:var(--fs-s,12px);color:#94A2B8;margin-top:3px}
.opb-chat{display:flex;flex-direction:column;gap:10px;margin-top:16px}
.opb-q{align-self:flex-end;max-width:88%;border:1px solid #2B4567;border-radius:12px 12px 3px 12px;padding:9px 13px;font-size:14px;line-height:1.4}
.opb-a{align-self:flex-start;max-width:94%;background:#0E2138;border:1px solid #1D3350;border-radius:12px 12px 12px 3px;padding:11px 13px;font-size:14px;line-height:1.55;color:#D3DCE9}
.opb-a small{display:block;font-size:var(--fs-s,12px);color:#94A2B8;margin-top:7px}
.opb-match{display:flex;align-items:baseline;justify-content:space-between;gap:10px 32px;flex-wrap:wrap;border-top:1px solid #1D3350;padding-top:16px}
.opb-match b{font-size:14.5px;font-weight:560}
.opb-match p{font-size:var(--fs-m,13px);color:#94A2B8;margin:3px 0 0}
.opb-eq{display:flex;align-items:baseline;gap:8px 22px;flex-wrap:wrap;font-size:14px;font-variant-numeric:tabular-nums}
.opb-eq span{color:#94A2B8}
.opb-eq b{font-weight:590}
.opb-eq u{text-decoration:none;display:inline-flex;align-items:center;gap:7px;color:#D3DCE9}
.opb-eq u:before{content:"";width:6px;height:6px;border-radius:50%;background:#5FD39A}
@media(max-width:980px){
  .opb-src{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 28px}
  .opb-nums,.opb-two{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:560px){
  .opb{gap:24px}
  .opb h2{font-size:23px}
  .opb-src{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px;padding:12px 0}
  .opb-src span,.opb-src em{display:none}
  .opb-src b{font-size:14px;font-weight:500}
  .opb-big strong{font-size:46px}
}
`

export default function OnePortalBrief({ theme, date, title, sources, numbers, attention, chat, match, picture, pictureFirst }) {
  const ui = (theme && theme.ui) || "'Inter', system-ui, sans-serif"
  const [first, ...rest] = numbers

  return (
    <section className="opb" style={{ fontFamily: ui }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div>
        <div className="opb-date">{date}</div>
        <h2>{title}</h2>
      </div>

      <div className="opb-src" aria-label="Feeding this portal">
        {sources.map((s) => (
          <div key={s.name}>
            <b>
              <i />
              {s.name}
              <em>{s.synced}</em>
            </b>
            <span>{s.detail}</span>
          </div>
        ))}
      </div>

      {picture && pictureFirst ? <div>{picture}</div> : null}

      <div className="opb-nums">
        <div className="opb-big">
          <small>{first.label}</small>
          <strong>{first.value}</strong>
          <span>{first.from}</span>
        </div>
        <dl className="opb-pairs">
          {rest.map((n) => (
            <div key={n.label}>
              <dt>{n.label}</dt>
              <dd>{n.value}</dd>
              <small>{n.from}</small>
            </div>
          ))}
        </dl>
      </div>

      {picture && !pictureFirst ? <div>{picture}</div> : null}

      <div className="opb-two">
        <div>
          <h3>Today</h3>
          <div className="opb-sub">Found by matching one system against another.</div>
          <div style={{ marginTop: 8 }}>
            {attention.map((a) => (
              <div key={a.text} className="opb-item">
                <b>{a.text}</b>
                <strong>{a.amount}</strong>
                <p>{a.why}</p>
                <small>From {a.from.toLowerCase().replace(/\s*\+\s*/g, ' and ')}</small>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3>Or text it</h3>
          <div className="opb-sub">The same numbers answer on WhatsApp. {chat.time}.</div>
          <div className="opb-chat">
            <div className="opb-q">{chat.q}</div>
            <div className="opb-a">
              {chat.a.map((line) => (
                <div key={line}>{line}</div>
              ))}
              <small>{chat.source}</small>
            </div>
          </div>
        </div>
      </div>

      <div className="opb-match">
        <div>
          <b>{match.title}</b>
          <p>{match.note}</p>
        </div>
        <div className="opb-eq">
          <span>
            This screen <b>{match.portal}</b>
          </span>
          <span>
            QuickBooks <b>{match.books}</b>
          </span>
          <u>Match</u>
        </div>
      </div>
    </section>
  )
}

// One picture per trade for the first screen of a sample portal: the tire
// rack, the shelves in each store, the buildings, the stages a job or a
// shipment moves through, the dates ahead. Each is drawn from the sample's own
// numbers, passed in by the page.
//
// They exist because the first screens were all the same list under a
// different headline, so every sample read as one template. The homepage
// sample has these pictures; the full samples did not.

const CSS = `
.tp{font-feature-settings:'cv01','ss03','cv11'}
.tp *{box-sizing:border-box}
.tp-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px 20px;flex-wrap:wrap;margin-bottom:16px}
.tp-h b{font-size:15px;font-weight:590;letter-spacing:-.01em;color:#F3F6FB}
.tp-h span{font-size:var(--fs-s2,12.5px);color:#94A2B8}
.tp-rack{display:grid;gap:12px}
.tp-rack>div{display:grid;grid-template-columns:104px minmax(0,1fr) auto;gap:16px;align-items:center}
.tp-rack em{font-style:normal;font-size:var(--fs-m2,13.5px);color:#D3DCE9;font-variant-numeric:tabular-nums}
.tp-rings{display:flex;flex-wrap:wrap;gap:5px}
.tp-rings i{width:24px;height:24px;border-radius:50%;border:5px solid #4F6C93;flex:none}
.tp-rings i.x{border-style:dashed;border-width:1px;border-color:#2B4567}
.tp-rack small,.tp-shelves small{font-size:var(--fs-s2,12.5px);color:#94A2B8;white-space:nowrap}
.tp-shelves{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:22px 36px}
.tp-shelves p{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0 0 8px;font-size:var(--fs-m2,13.5px);color:#D3DCE9}
.tp-slots{display:flex;gap:3px;align-items:flex-end;border-bottom:1px solid #2B4567;padding-bottom:3px;min-height:33px;flex-wrap:wrap}
.tp-slots i{width:11px;height:28px;border-radius:2px;background:#4F6C93;flex:none}
.tp-slots i.x{background:none;border:1px dashed #2B4567}
.tp-street{display:flex;gap:30px;align-items:flex-end;flex-wrap:wrap;border-bottom:1px solid #2B4567;padding-bottom:0}
.tp-bld{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.tp-bld p{margin:0;font-size:var(--fs-m,13px);color:#D3DCE9;line-height:1.3}
.tp-bld p small{display:block;font-size:var(--fs-s,12px);color:#94A2B8}
.tp-units{display:grid;gap:3px;border:1px solid #2B4567;border-bottom:0;padding:6px;border-radius:3px 3px 0 0}
.tp-units i{width:13px;height:11px;border-radius:1px;background:#4F6C93}
.tp-units i.o{background:none;border:1px solid #94A2B8}
.tp-units i.v{background:none;border:1px dashed #2B4567}
.tp-key{display:flex;gap:6px 20px;flex-wrap:wrap;margin-top:12px;font-size:var(--fs-s2,12.5px);color:#94A2B8}
.tp-key span{display:inline-flex;align-items:center;gap:7px}
.tp-key i{width:11px;height:10px;border-radius:1px;background:#4F6C93;display:inline-block}
.tp-key i.o{background:none;border:1px solid #94A2B8}
.tp-key i.v{background:none;border:1px dashed #2B4567}
.tp-stages{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:0 22px;position:relative}
.tp-stages:before{content:"";position:absolute;left:5px;right:0;top:5px;border-top:1px solid #2B4567}
.tp-stage>b{display:block;position:relative;padding-top:20px;font-size:var(--fs-m2,13.5px);font-weight:560;color:#F3F6FB}
.tp-stage>b:before{content:"";position:absolute;left:0;top:0;width:11px;height:11px;border-radius:50%;background:#081627;border:1px solid #94A2B8}
.tp-stage.on>b:before{background:#5FD39A;border-color:#5FD39A}
.tp-stage>small{display:block;font-size:var(--fs-s2,12.5px);color:#94A2B8;margin-top:2px}
.tp-stage ul{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:9px}
.tp-stage li{font-size:var(--fs-m,13px);color:#D3DCE9;line-height:1.35}
.tp-stage li span{display:block;font-size:var(--fs-s2,12.5px);color:#94A2B8}
.tp-dates{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:0 18px;position:relative}
.tp-dates:before{content:"";position:absolute;left:0;right:0;top:27px;border-top:1px solid #2B4567}
.tp-date>em{display:block;font-style:normal;font-size:var(--fs-s2,12.5px);color:#94A2B8;height:18px}
.tp-date>i{display:block;width:9px;height:9px;border-radius:50%;background:#4F6C93;margin:5px 0 12px;position:relative}
.tp-date>b{display:block;font-size:var(--fs-m2,13.5px);font-weight:560;color:#F3F6FB;line-height:1.3}
.tp-date>span{display:block;font-size:var(--fs-s2,12.5px);color:#A6B5CA;margin-top:2px;line-height:1.4}
@media(max-width:760px){
  .tp-rack>div{grid-template-columns:minmax(0,1fr) auto}
  .tp-rack .tp-rings{grid-column:1 / -1;order:3}
  .tp-rings i{width:19px;height:19px;border-width:4px}
  .tp-dates{grid-template-columns:minmax(0,1fr);gap:18px}
  .tp-stages{grid-template-columns:minmax(0,1fr);gap:0}
  .tp-stages:before,.tp-dates:before{display:none}
  .tp-stage>b{padding-top:0;padding-left:20px}
  .tp-stage>b:before{top:4px}
  .tp-stage{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:0 12px;padding:11px 0;border-top:1px solid rgba(170,200,255,.1)}
  .tp-stage>b{font-size:15px}
  .tp-stage>small{margin:0;font-size:14px;color:#A6B5CA;text-align:right}
  .tp-stage ul{display:none;grid-column:1 / -1;padding-left:20px;margin-top:10px}
  .tp-stage.on ul{display:grid}
  .tp-date{display:grid;grid-template-columns:86px minmax(0,1fr);gap:0 10px}
  .tp-date>i{display:none}
  .tp-date>em{height:auto;grid-row:1 / span 2}
  .tp-street{gap:20px}
}
`

function Frame({ title, note, children }) {
  return (
    <div className="tp">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="tp-h">
        <b>{title}</b>
        {note ? <span>{note}</span> : null}
      </div>
      {children}
    </div>
  )
}

const times = (n) => Array.from({ length: Math.max(0, n) })

/** rows: [{ label, n, note }] — one ring per tire on hand, up to `cap`. */
export function Rack({ title, note, rows, cap = 24 }) {
  return (
    <Frame title={title} note={note}>
      <div className="tp-rack">
        {rows.map((r) => (
          <div key={r.label}>
            <em>{r.label}</em>
            <div className="tp-rings">
              {times(Math.min(r.n, cap)).map((_, i) => <i key={i} />)}
              {times(Math.min(cap - r.n, 4)).map((_, i) => <i key={`x${i}`} className="x" />)}
            </div>
            <small>{r.note}</small>
          </div>
        ))}
      </div>
    </Frame>
  )
}

/** stores: [{ name, left, room, note }] — one slot per piece on the shelf. */
export function Shelves({ title, note, stores, cap = 16 }) {
  return (
    <Frame title={title} note={note}>
      <div className="tp-shelves">
        {stores.map((s) => (
          <div key={s.name}>
            <p>
              <span>{s.name}</span>
              <small>{s.note}</small>
            </p>
            <div className="tp-slots">
              {times(Math.min(s.left, cap)).map((_, i) => <i key={i} />)}
              {times(Math.min(Math.max(cap - s.left, 0), s.room || 0)).map((_, i) => <i key={`x${i}`} className="x" />)}
            </div>
          </div>
        ))}
      </div>
    </Frame>
  )
}

/** list: [{ name, sub, units, open, vacant }] — one square per unit. */
export function Buildings({ title, note, list, keys }) {
  return (
    <Frame title={title} note={note}>
      <div className="tp-street">
        {list.map((b) => {
          const cols = b.units > 12 ? 6 : b.units > 6 ? 4 : Math.min(b.units, 4)
          return (
            <div className="tp-bld" key={b.name}>
              <p>
                {b.name}
                <small>{b.sub}</small>
              </p>
              <div className="tp-units" style={{ gridTemplateColumns: `repeat(${cols}, 13px)` }}>
                {times(b.units).map((_, i) => (
                  <i key={i} className={i < b.vacant ? 'v' : i < b.vacant + b.open ? 'o' : ''} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <div className="tp-key">
        <span><i />{keys[0]}</span>
        <span><i className="o" />{keys[1]}</span>
        <span><i className="v" />{keys[2]}</span>
      </div>
    </Frame>
  )
}

/** stages: [{ name, sub, on, items: [{ a, b }] }] — what sits at each step. */
export function Stages({ title, note, stages }) {
  return (
    <Frame title={title} note={note}>
      <div className="tp-stages" style={{ ['--n']: stages.length }}>
        {stages.map((s) => (
          <div key={s.name} className={`tp-stage${s.on ? ' on' : ''}`}>
            <b>{s.name}</b>
            <small>{s.sub}</small>
            <ul>
              {s.items.map((it) => (
                <li key={it.a}>
                  {it.a}
                  <span>{it.b}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Frame>
  )
}

/** dates: [{ when, name, note }] — what is coming, in date order. */
export function Dates({ title, note, dates }) {
  return (
    <Frame title={title} note={note}>
      <div className="tp-dates" style={{ ['--n']: dates.length }}>
        {dates.map((d) => (
          <div key={d.name} className="tp-date">
            <em>{d.when}</em>
            <i />
            <b>{d.name}</b>
            <span>{d.note}</span>
          </div>
        ))}
      </div>
    </Frame>
  )
}

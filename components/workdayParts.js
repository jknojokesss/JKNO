// Small pieces shared by the samples a business can run its whole day in (the general contractor and the
// plumber): money and dates, form fields, one-line rows. The look is lib/workdayCss.js.
// All of them are pinned to Wednesday, December 30, 2026; cash looks four weeks out, to January 26.
import { useState } from 'react'
import { DEMO_UI as ui } from '../lib/demoFonts'

export const INK = '#F3F6FB', CARD = '#0E2138', BORDER = '#1D3350', MUTED = '#A6B5CA', RED = '#F0A08C'

export const fmt = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US')
export const sum = (list, f) => list.reduce((t, x) => t + f(x), 0)
export const num = (v) => +(parseFloat(String(v).replace(/[$,]/g, '')) || 0).toFixed(2)
export const names = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1])

export const TODAY = '2026-12-30', HORIZON = '2027-01-26'
export const CLOSED = { '2027-01-01': "New Year's Day" }
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const dshort = (d) => (d ? `${MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}` : '')
export const at = (d) => new Date(d + 'T12:00:00Z')
export const plus = (d, n) => { const x = at(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
export const weekday = (d) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][at(d).getUTCDay()]
export const dayName = (d) => (d === TODAY ? 'Today' : d === plus(TODAY, 1) ? 'Tomorrow' : `${weekday(d)}, ${dshort(d)}`)
export const WEEKS = ['2026-12-28', '2027-01-04', '2027-01-11'].map((m) => [0, 1, 2, 3, 4].map((n) => plus(m, n)))
export const OPEN_DAYS = WEEKS.flat().filter((d) => d >= TODAY && !CLOSED[d])

export const input = { width: '100%', fontFamily: ui, fontSize: 17, padding: '14px', borderRadius: 5, border: `1px solid ${BORDER}`, background: CARD, color: INK, outline: 'none' }
export const Go = ({ children, onClick, disabled, quiet }) => (
  <button disabled={disabled} onClick={onClick} style={{ width: '100%', minHeight: 54, borderRadius: 5, fontWeight: 600, fontSize: 16.5, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.35 : 1, border: `1px solid ${quiet ? '#34537C' : INK}`, background: quiet ? 'transparent' : INK, color: quiet ? INK : '#07142A', marginTop: quiet ? 10 : 0 }}>{children}</button>
)
export const F = ({ t, children, note }) => <label style={{ display: 'block', marginBottom: 18 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 17, marginBottom: 8 }}>{t}</span>{children}{note && <small style={{ display: 'block', color: MUTED, fontSize: 15, marginTop: 7 }}>{note}</small>}</label>
export const Pick = ({ value, onChange, list, first }) => <select style={input} value={value} onChange={(e) => onChange(e.target.value)}>{first && <option value="">{first}</option>}{list.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>
export const Money$ = ({ value, onChange, big }) => <input style={{ ...input, ...(big ? { fontSize: 26, fontWeight: 600 } : {}) }} inputMode="decimal" placeholder="$0" value={value} onChange={(e) => onChange(e.target.value)} />
export const KV = ({ k, v, sum: s, children }) => <div className={`kf-kv${s ? ' sum' : ''}`}><span>{k}{children}</span><b>{v}</b></div>
export const Act = ({ t, s, b, go, w, name }) => <div className="kf-r act"><span>{name ? <button className="kf-l" onClick={name}>{t}</button> : <b>{t}</b>}{s && <small>{s}</small>}</span>{b && <button className={`kf-b${w ? ' w' : ''}`} onClick={go}>{b}</button>}</div>
// "Somebody else" lets a new name in, so a picker is never a dead end.
export function Who({ t, list, value, onChange }) {
  const [typed, setTyped] = useState(false)
  return <F t={t}>{typed ? <input style={input} autoFocus placeholder="Name" value={value} onChange={(e) => onChange(e.target.value)} />
    : <select style={input} value={value} onChange={(e) => { if (e.target.value === '+') { setTyped(true); onChange('') } else onChange(e.target.value) }}><option value="">Pick one</option>{list.map((o) => <option key={o}>{o}</option>)}<option value="+">Somebody else</option></select>}</F>
}

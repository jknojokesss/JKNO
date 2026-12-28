// The top of the homepage: the job as it is done by hand today, then the
// answer. Jonathan, Dec 28 2026: "need to show people what the software will
// help them with". Until then the page opened with the answer alone, and a
// stranger had to work out what it was the answer to. Then it showed the problem
// and jumped to "One portal": "it doesnt say like the soultion is". So the two
// stand side by side, same size, about the same invoice.
//
// The invoice is the same one the sample below traces (Hobart Tire, invoice
// 88213 in homeSample.js), so the two always agree.
import { useEffect, useRef } from 'react'

// What somebody types, where. It finishes the last number: left at "$41", Jonathan read it as a wrong total.
const TYPED = [
  ['Stock sheet', '225/65R17', '4 in'],
  ['Register', '225/65R17', '$104.50'],
  ['QuickBooks', '88213', '$418.00'],
]

// The same invoice in the portal. It says "Cost" and not "Register": the portal reads a register, it does not write to one.
const DONE = [
  ['Stock', '225/65R17', '4 added'],
  ['Cost', '225/65R17', '$104.50'],
  ['QuickBooks', '88213', '$418.00'],
]

export default function HomeBefore() {
  const box = useRef(null)

  // Sent already typed, so it reads without scripts. The browser empties it and types it again, once.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) return undefined
    const cells = [...box.current.querySelectorAll('u')]
    const words = cells.map((c) => c.firstChild.textContent)
    const caret = box.current.querySelector('s')
    cells.forEach((c) => { c.firstChild.textContent = '' })
    let i = 0
    let n = 0
    let timer = null
    const step = () => {
      n += 1
      cells[i].firstChild.textContent = words[i].slice(0, n)
      cells[i].appendChild(caret)
      cells.forEach((c, k) => c.classList.toggle('at', k === i))
      if (n < words[i].length) timer = setTimeout(step, 85)
      else if (i + 1 < cells.length) { i += 1; n = 0; timer = setTimeout(step, i % 2 ? 260 : 520) }
    }
    timer = setTimeout(step, 700)
    return () => {
      clearTimeout(timer)
      cells.forEach((c, k) => { c.firstChild.textContent = words[k] })
      cells[cells.length - 1].appendChild(caret)
    }
  }, [])

  return (
    <div className="now num">
      <h1>Right now, somebody in your office types the same invoice in three times.</h1>
      <div className="pic" aria-hidden="true" ref={box}>
        <small>Supplier invoice 88213, typed in by hand</small>
        {TYPED.map(([where, a, b], i) => (
          <div key={where}>
            <b>{where}</b>
            <u>{a}</u>
            <u className={i === TYPED.length - 1 ? 'at' : undefined}>
              {b}
              {i === TYPED.length - 1 && <s />}
            </u>
          </div>
        ))}
      </div>
      <h2>The solution: it goes in once, and your portal does the rest.</h2>
      <div className="pic done" aria-hidden="true">
        <small>Supplier invoice 88213, in your portal</small>
        {DONE.map(([where, a, b]) => (
          <div key={where}>
            <b>{where}</b>
            <span>{a}</span>
            <span>
              {b}
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 9.5l3.6 3.6 7.4-8" /></svg>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

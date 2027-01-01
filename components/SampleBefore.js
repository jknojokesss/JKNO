// The popup in front of a sample that has its own page: the job by hand today,
// then the same job in the portal. The words, look and behaviour all live in
// public/sample-before.js, which the shared samples (public/try.html) use too.
//
// It is part of the page as sent, so the portal never shows on its own first
// and an AI assistant reading the page gets the words. pages/_app.js puts it
// on every page; it draws nothing where the address has no entry.
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import BEFORE from '../public/sample-before.js'
import { isDemoEmbedQuery } from '../lib/demoEmbed'

// Going from one sample into another and back does not ask again. A reload does.
const seen = new Set()

// The same tab can be in the side menu and in the phone menu; either switches it.
function openTab(name) {
  const tab = [...document.querySelectorAll('nav button, .jk-rail button, .mobilenav button, .qbnav button')].find(
    (b) => b.textContent.replace(/\s*\d+$/, '').trim() === name,
  )
  // Already on it: a click would only close what the sample opens by itself (the roofing sample's first job).
  if (tab && !tab.classList.contains('on')) tab.click()
}

function Popup({ slug }) {
  const box = useRef(null)
  const [open, setOpen] = useState(() => !seen.has(slug))
  useEffect(() => {
    const el = box.current
    if (!el) return undefined
    let stop = null
    let wait = 0
    const begin = () => {
      // The samples built by components/Workbench.js draw themselves again once the visitor's date is known. Starting
      // before that outlined a card and opened a tab on the copy that was about to be thrown away.
      if (document.querySelector('.tr:not([data-ready])')) { wait = requestAnimationFrame(begin); return }
      const behind = [...el.parentElement.children].filter((e) => e !== el && !/^(STYLE|SCRIPT)$/.test(e.tagName))
      stop = BEFORE.start(el, slug, behind, openTab, () => { seen.add(slug); setOpen(false) })
    }
    begin()
    return () => { cancelAnimationFrame(wait); if (stop) stop() }
  }, [slug])
  if (!open) return <style dangerouslySetInnerHTML={{ __html: BEFORE.CSS }} />
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: BEFORE.CSS }} />
      <div
        id="before"
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bfh"
        dangerouslySetInnerHTML={{ __html: BEFORE.html(slug) }}
      />
    </>
  )
}

export default function SampleBefore() {
  const { pathname, query } = useRouter()
  const slug = pathname.slice(1)
  const entry = BEFORE.ENTRIES[slug]
  if (!entry || isDemoEmbedQuery(query) || (entry.skip && query[entry.skip])) return null
  return <Popup key={slug} slug={slug} />
}

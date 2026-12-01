// הודעת עוגיות. The site stores only what it needs (theme, accessibility choices, this notice),
// so it tells and asks nothing: one line and "הבנתי". If statistics or tracking are ever added,
// this must become "אישור" / "דחייה", with nothing loaded before approval (legal-pages skill).
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

const KEY = 'cookie-notice'

export function CookieNotice() {
  const [open, setOpen] = useState(() => localStorage.getItem(KEY) !== 'seen')
  const bar = useRef<HTMLDivElement>(null)

  // While open, reserve its height at the bottom of the page and lift the accessibility button above it.
  useEffect(() => {
    const root = document.documentElement
    const el = bar.current
    if (!open || !el) { root.style.removeProperty('--cookie-h'); return }
    const set = () => root.style.setProperty('--cookie-h', `${el.offsetHeight}px`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => { ro.disconnect(); root.style.removeProperty('--cookie-h') }
  }, [open])

  if (!open) return null
  return (
    <div ref={bar} className="cookie" role="region" aria-label="הודעת עוגיות" dir="rtl">
      <p>האתר שומר בדפדפן רק מה שצריך כדי לעבוד: סימן הכניסה למערכת, מצב התצוגה ובחירות הנגישות. פרטים ב<Link to="/privacy">מדיניות הפרטיות</Link>.</p>
      <button type="button" className="cookie-ok" onClick={() => { localStorage.setItem(KEY, 'seen'); setOpen(false) }}>הבנתי</button>
    </div>
  )
}

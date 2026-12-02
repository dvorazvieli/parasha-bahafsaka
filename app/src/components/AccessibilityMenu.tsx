// The accessibility menu: a small round button with the accessibility icon (named "נגישות" for screen readers) on every screen.
// Where it sits depends on the screen: "bar" at the end of the menu pill on the home page (and the rep's top bar), "side" in the owner's side menu, "float" in the top corner of the open pages.
// It only changes how things look, through classes on <html> and CSS (index.css, "ACCESSIBILITY MENU").
// It is a comfort tool: the accessibility itself is what was checked and fixed in the screens.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

type Prefs = { size: 0 | 1 | 2; contrast: boolean; links: boolean; font: boolean; spacing: boolean; still: boolean }
const NONE: Prefs = { size: 0, contrast: false, links: false, font: false, spacing: false, still: false }
const KEY = 'a11y'

function load(): Prefs {
  try { return { ...NONE, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return NONE }
}

/** Put the saved choices on <html> as soon as the app starts. */
export function applyA11y(p: Prefs = load()) {
  const c = document.documentElement.classList
  c.toggle('a11y-size-1', p.size === 1)
  c.toggle('a11y-size-2', p.size === 2)
  c.toggle('a11y-contrast', p.contrast)
  c.toggle('a11y-links', p.links)
  c.toggle('a11y-font', p.font)
  c.toggle('a11y-spacing', p.spacing)
  c.toggle('a11y-still', p.still)
}

const TOGGLES: { key: keyof Omit<Prefs, 'size'>; label: string }[] = [
  { key: 'contrast', label: 'ניגודיות גבוהה' },
  { key: 'links', label: 'הדגשת קישורים' },
  { key: 'font', label: 'גופן קריא' },
  { key: 'spacing', label: 'מרווח שורות גדול' },
  { key: 'still', label: 'עצירת אנימציות' },
]

export function AccessibilityMenu({ place }: { place: 'bar' | 'side' | 'float' }) {
  const [open, setOpen] = useState(false)
  const [prefs, setPrefs] = useState<Prefs>(load)
  const btn = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    applyA11y(prefs)
    localStorage.setItem(KEY, JSON.stringify(prefs))
  }, [prefs])

  useEffect(() => {
    if (!open) return
    panel.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const onClick = (e: MouseEvent) => {
      if (!panel.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick) }
  }, [open])

  function close() { setOpen(false); btn.current?.focus() }

  return (
    <div className={`a11y a11y-${place}`} dir="rtl">
      <button ref={btn} type="button" className="a11y-btn" aria-label="נגישות" title="נגישות" aria-expanded={open} aria-controls="a11y-panel" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="4.5" r="2" /><path d="M5 8.5l7 1.5 7-1.5M12 10v5M12 15l-3.5 6M12 15l3.5 6" />
        </svg>
      </button>
      {open && (
        <div ref={panel} id="a11y-panel" className="a11y-panel" role="dialog" aria-label="תפריט נגישות">
          <h2>נגישות</h2>
          <div className="a11y-row" role="group" aria-label="גודל טקסט">
            <span>גודל טקסט</span>
            {(['רגיל', 'גדול', 'גדול מאוד'] as const).map((t, i) => (
              <button key={t} type="button" aria-pressed={prefs.size === i} onClick={() => setPrefs({ ...prefs, size: i as Prefs['size'] })}>{t}</button>
            ))}
          </div>
          {TOGGLES.map((t) => (
            <button key={t.key} type="button" className="a11y-toggle" aria-pressed={prefs[t.key]} onClick={() => setPrefs({ ...prefs, [t.key]: !prefs[t.key] })}>
              <span className="a11y-check" aria-hidden="true">{prefs[t.key] ? '✓' : ''}</span>{t.label}
            </button>
          ))}
          <div className="a11y-foot">
            <button type="button" onClick={() => setPrefs(NONE)}>איפוס</button>
            <Link to="/accessibility" onClick={() => setOpen(false)}>הצהרת נגישות</Link>
            <button type="button" onClick={close}>סגירה</button>
          </div>
          <p className="a11y-note">הבחירות נשמרות בדפדפן הזה.</p>
        </div>
      )}
    </div>
  )
}

/** "דילוג לתוכן": the first thing the keyboard reaches on every screen. */
export function SkipLink({ to = '#main' }: { to?: string }) {
  return <a className="a11y-skip" href={to}>דילוג לתוכן</a>
}

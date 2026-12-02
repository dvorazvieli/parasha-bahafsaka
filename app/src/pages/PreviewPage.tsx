// תצוגה מקדימה (owner): what a representative sees, without signing in as one (screens-spec.html, "weekly" as the owner).
// The owner may see every content anyway, so this is only a screen: the same parts as RepPage, with a banner.
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { toIso, today } from '../lib/schools'
import { Expired, Weekly } from './RepPage'

type View = 'valid' | 'expired' | 'none'
const VIEWS: { id: View; label: string; banner: string }[] = [
  { id: 'valid', label: 'מנוי בתוקף', banner: 'כך נראה המסך אצל בית ספר עם מנוי בתוקף.' },
  { id: 'expired', label: 'המנוי הסתיים', banner: 'כך רואה נציגה של בית ספר שהמנוי שלו הסתיים.' },
  { id: 'none', label: 'מייל שלא רשום', banner: 'כך רואה מי שנכנסה עם מייל שלא רשום באף בית ספר.' },
]

export function PreviewPage() {
  const [view, setView] = useState<View>('valid')
  const [playing, setPlaying] = useState(false)
  const h1 = useRef<HTMLHeadingElement>(null)
  useEffect(() => { document.title = 'תצוגה מקדימה · פרשה בהפסקה' }, [])

  const lastMonth = new Date(today())
  lastMonth.setMonth(lastMonth.getMonth() - 1)
  const banner = VIEWS.find((v) => v.id === view)!.banner

  return (
    <>
      <div className="s-banner" role="note"><Icon name="preview" /><span><b>תצוגה מקדימה:</b> {banner}</span></div>
      <div className="s-tools" role="group" aria-label="מה להציג" style={{ justifyContent: "flex-start", gap: 8 }}>
        {VIEWS.map((v) => (
          <button key={v.id} type="button" className={`s-btn small${view === v.id ? ' primary' : ''}`} aria-pressed={view === v.id}
            onClick={() => { setView(v.id); setPlaying(false) }}>{v.label}</button>
        ))}
      </div>

      {view === 'valid' && <Weekly h1={h1} school="תצוגה מקדימה" playing={playing} setPlaying={setPlaying} />}
      {view === 'expired' && <Expired h1={h1} school="בית ספר לדוגמה" end={toIso(lastMonth)} />}
      {view === 'none' && (
        <div className="s-stop glass-card">
          <span className="lq" aria-hidden="true">!</span>
          <h1 className="s-h1" tabIndex={-1} ref={h1}>אין לך גישה למערכת הזו</h1>
          <p>המייל <bdi dir="ltr">someone@gmail.example</bdi> לא רשום אצלנו. נציגה של בית ספר נכנסת עם המייל שבית הספר רשם.</p>
          <p className="small">למטה יש לה כפתורי "יציאה, וכניסה עם מייל אחר" ו"חזרה לדף הבית".</p>
        </div>
      )}
    </>
  )
}

// A school representative (screens-spec.html: weekly, expired, play). A top bar only, one screen.
// The database gives her only this week's content (the coming Shabbat's parasha), and only while the subscription is valid,
// so there is no "previous weeks" list: a representative can't take the whole year's content.
import { friendlyErrorText } from '../lib/error-logging/friendly-error'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'
import { Icon } from '../components/Icon'
import { Poster } from '../components/Poster'
import { signedUrl } from '../lib/contents'
import { dayMonth, weekOf } from '../lib/parasha'
import { endsSoon, fmt, today } from '../lib/schools'
import { signOut } from '../lib/session'
import { supabase } from '../lib/supabase'
import type { Content, Parasha } from '../lib/types'
import { Mail } from './LegalPage'
import { Projection } from './Projection'
import { logEvent } from '../lib/log-event'

type Props = { email: string; school: string; valid: boolean; end: string }

export function RepPage({ email, school, valid, end }: Props) {
  const h1 = useRef<HTMLHeadingElement>(null)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    document.title = `${valid ? 'התוכן של השבוע' : 'המנוי הסתיים'} · פרשה בהפסקה`
    if (!playing) h1.current?.focus()
  }, [valid, playing])

  return (
    <div className="s-app rep">
      <SkipLink />
      <header className="s-top">
        <Link className="s-logo" to="/"><img src="/brand/logo-transparent.png" alt="פרשה בהפסקה: לדף הבית" /></Link>
        <div className="s-school"><small>מקרינות עבור</small><b><bdi>{school}</bdi></b></div>
        <div className="s-user">
          <bdi dir="ltr">{email}</bdi>
          <AccessibilityMenu place="bar" />
          <button className="s-btn small" type="button" onClick={signOut}><Icon name="out" />יציאה</button>
        </div>
      </header>
      <main id="main" className="s-main" tabIndex={-1}>
        <div className="s-inner">
          {valid ? <Weekly h1={h1} school={school} end={end} playing={playing} setPlaying={setPlaying} logPlays /> : <Expired h1={h1} school={school} end={end} />}
        </div>
      </main>
    </div>
  )
}

type H1 = React.RefObject<HTMLHeadingElement | null>

/** "המנוי הסתיים". Also used by the owner's preview. */
export function Expired({ h1, school, end }: { h1?: H1; school: string; end: string }) {
  return (
    <div className="s-stop glass-card">
      <span className="lq" aria-hidden="true">!</span>
      <h1 className="s-h1" tabIndex={-1} ref={h1}>המנוי הסתיים</h1>
      <p>המנוי של <bdi>{school}</bdi> הסתיים ב־{fmt(end)}. לכן התוכן לא מוצג.</p>
      <p>לחידוש המנוי אפשר לפנות אלינו: <Mail /></p>
    </div>
  )
}

/** "התוכן של השבוע", with the projection. Also used by the owner's preview (school = "תצוגה מקדימה"). */
export function Weekly({ h1, school, end, playing, setPlaying, logPlays }: {
  h1?: H1; school: string; end?: string; playing: boolean; setPlaying: (b: boolean) => void; logPlays?: boolean
}) {
  const week = weekOf(today())
  const [names, setNames] = useState<Parasha[] | null>(null)
  const [content, setContent] = useState<Content | null | undefined>(undefined)
  const [error, setError] = useState('')

  const getUrl = useCallback((p: string) => signedUrl(p, 4 * 3600), [])
  const close = useCallback(() => setPlaying(false), [setPlaying])

  const load = useCallback(async () => {
    setError('')
    const [p, c] = await Promise.all([
      supabase.from('parashot').select('*').in('id', week.ids.length ? week.ids : [0]),
      // the rules return only this week's active content; the filter here only keeps the screen honest
      supabase.from('contents').select('*').eq('is_active', true).in('parasha_id', week.ids.length ? week.ids : [0]),
    ])
    if (p.error || c.error) return setError(friendlyErrorText(p.error ?? c.error, { source: 'rep_weekly', action: 'load', what: 'את התוכן' }))
    setNames(p.data)
    setContent(c.data?.[0] ?? null)
  }, [week.ids.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])
  // one row each time a representative opens the projection
  useEffect(() => {
    if (playing && logPlays && content) void logEvent('content_projected', { table: 'contents', record_id: content.id, what: `הקרנה: ${school}`, school })
  }, [playing]) // eslint-disable-line react-hooks/exhaustive-deps

  const name = names?.map((n) => n.name).join('־') ?? ''
  const pid = week.ids[0] ?? 0

  return (
    <>
      <div className="s-head">
        <div>
          <h1 className="s-h1" tabIndex={-1} ref={h1}>התוכן של השבוע</h1>
          <p>{week.ids.length ? `שבוע פרשת ${name} · ` : ''}שבת {dayMonth(week.shabbat)}</p>
        </div>
        {end && endsSoon({ end_date: end, is_trial: false }) && <span className="s-badge soon">המנוי מסתיים ב־{fmt(end)}</span>}
      </div>

      {error ? (
        <div className="s-error" role="alert">
          <p>{error}</p>
          <button className="s-btn" onClick={load}>לנסות שוב</button>
        </div>
      ) : content === undefined ? (
        <p className="s-loading" role="status">טוענת את התוכן של השבוע…</p>
      ) : !week.ids.length ? (
        <div className="glass-card s-empty">השבת הזו חג, ואין פרשת שבוע. נתראה בשבוע הבא.</div>
      ) : !content ? (
        <div className="glass-card s-empty">התוכן של פרשת {name} יעלה בקרוב.</div>
      ) : (
        <section className="s-week glass-card" aria-label="התוכן של השבוע">
          <Poster id={pid} name={name} content={content} big />
          <div>
            <span className="eyebrow">השבוע על המסכים</span>
            <h2>פרשת {name}</h2>
            <p>{content.description}{content.description ? ' · ' : ''}{content.kind === 'image' ? 'תמונה' : `סרטון${content.duration ? `, ${content.duration} דקות` : ''}`}</p>
            <button className="s-projbtn" type="button" onClick={() => setPlaying(true)}>
              <i aria-hidden="true"><b /></i>
              <span>הקרנה<span className="sub">מסך מלא, וחוזר על עצמו עד שעוצרים</span></span>
            </button>
          </div>
        </section>
      )}

      {playing && content && <Projection content={content} name={name} pid={pid} school={school} getUrl={getUrl} onClose={close} />}
    </>
  )
}

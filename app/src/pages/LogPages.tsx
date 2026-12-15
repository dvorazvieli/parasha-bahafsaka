// The two logs, for the owner only (the database rules decide; these screens only follow them).
// "יומן פעולות" (/admin/logs) is in the menu. "יומן שגיאות" (/admin/errors) is not: see the note in OwnerShell.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Dialog } from '../components/Dialog'
import { useToast } from '../components/Toast'
import { friendlyErrorText } from '../lib/error-logging/friendly-error'
import { logEvent } from '../lib/log-event'
import { supabase } from '../lib/supabase'

const DAY = 86400000

/** dd/MM/yyyy HH:mm:ss, Israel time. */
const stamp = (iso: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}:${p.second}`
}

/** Removes what would break a PostgREST filter. */
const clean = (q: string) => q.trim().replace(/[,()*"\\%]/g, '')

type Range = { days: number | null; from: string; to: string }

/** "7 ימים", "30 ימים", "90 ימים", or from a date to a date. */
function RangePicker({ range, setRange }: { range: Range; setRange: (r: Range) => void }) {
  return (
    <>
      <fieldset className="s-chips">
        <legend>תקופה</legend>
        {[7, 30, 90].map((d) => (
          <button key={d} type="button" aria-pressed={range.days === d} onClick={() => setRange({ days: d, from: '', to: '' })}>{d} ימים</button>
        ))}
      </fieldset>
      <label className="s-field s-date" htmlFor="lg-from">מתאריך
        <input id="lg-from" type="date" value={range.from} onChange={(e) => setRange({ ...range, days: null, from: e.target.value })} />
      </label>
      <label className="s-field s-date" htmlFor="lg-to">עד תאריך
        <input id="lg-to" type="date" value={range.to} onChange={(e) => setRange({ ...range, days: null, to: e.target.value })} />
      </label>
    </>
  )
}

/** Start and end of the period, as ISO times (dates are Israel days). */
function bounds(r: Range): { gte?: string; lt?: string } {
  if (r.days) return { gte: new Date(Date.now() - r.days * DAY).toISOString() }
  return {
    gte: r.from ? new Date(`${r.from}T00:00:00+02:00`).toISOString() : undefined,
    lt: r.to ? new Date(new Date(`${r.to}T00:00:00+02:00`).getTime() + DAY).toISOString() : undefined,
  }
}

function Pager({ page, size, total, setPage, what }: { page: number; size: number; total: number; setPage: (n: number) => void; what: string }) {
  const pages = Math.max(1, Math.ceil(total / size))
  const first = total ? page * size + 1 : 0
  return (
    <nav className="s-pager" aria-label={`עמודים של ${what}`}>
      <span>מציג {first}–{Math.min(total, (page + 1) * size)} מתוך {total} רשומות</span>
      <button className="s-btn small" type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>הקודם</button>
      <span>עמוד {page + 1} מתוך {pages}</span>
      <button className="s-btn small" type="button" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>הבא</button>
    </nav>
  )
}

// ---------------------------------------------------------------- יומן פעולות

const TYPES: Record<string, { label: string; cls: string }> = {
  user_login: { label: 'כניסה', cls: 'ev-in' },
  user_logout: { label: 'יציאה', cls: 'ev-in' },
  permission_denied: { label: 'ניסיון כניסה בלי הרשאה', cls: 'ev-del' },
  record_created: { label: 'הוספה', cls: 'ev-add' },
  record_updated: { label: 'שינוי', cls: 'ev-upd' },
  record_deleted: { label: 'מחיקה', cls: 'ev-del' },
  email_sent: { label: 'מייל נשלח', cls: 'ev-mail' },
  export_generated: { label: 'ייצוא', cls: 'ev-other' },
  admin_action: { label: 'פעולת ניהול', cls: 'ev-other' },
  content_projected: { label: 'הקרנה', cls: 'ev-mail' },
}

type LogRow = { id: string; event_type: string; metadata: Record<string, unknown> | null; created_at: string }

/** Email → a name from the list: the owner's name, or the representative and her school. */
function usePeople() {
  const [people, setPeople] = useState<Map<string, string>>(new Map())
  useEffect(() => {
    Promise.all([
      supabase.from('allowed_users').select('email, full_name'),
      supabase.from('school_emails').select('email, label, schools(name)'),
    ]).then(([o, r]) => {
      const m = new Map<string, string>()
      for (const u of o.data ?? []) m.set(u.email.toLowerCase(), u.full_name || 'בעלת העסק')
      for (const e of r.data ?? []) {
        const school = (e.schools as unknown as { name: string } | null)?.name
        m.set(e.email.toLowerCase(), ['נציגה', e.label, school].filter(Boolean).join(', '))
      }
      setPeople(m)
    })
  }, [])
  return people
}

export function ActionLogPage() {
  const SIZE = 25
  const people = usePeople()
  const [rows, setRows] = useState<LogRow[] | null>(null)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')
  const [type, setType] = useState('')
  const [range, setRange] = useState<Range>({ days: 30, from: '', to: '' })
  const [who, setWho] = useState('')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const h1 = useRef<HTMLHeadingElement>(null)

  useEffect(() => { document.title = 'יומן פעולות · פרשה בהפסקה'; h1.current?.focus() }, [])
  useEffect(() => setPage(0), [type, range, who])

  const load = useCallback(async () => {
    setError('')
    let q = supabase.from('system_logs').select('id, event_type, metadata, created_at', { count: 'exact' })
    if (type) q = q.eq('event_type', type)
    const b = bounds(range)
    if (b.gte) q = q.gte('created_at', b.gte)
    if (b.lt) q = q.lt('created_at', b.lt)
    const w = clean(who)
    if (w) {
      // by email, or by a name on the list
      const named = [...people].filter(([, n]) => n.includes(w)).map(([e]) => `"${e}"`)
      q = q.or([`metadata->>email.ilike.*${w}*`, ...(named.length ? [`metadata->>email.in.(${named.join(',')})`] : [])].join(','))
    }
    const { data, count, error } = await q.order('created_at', { ascending: false }).range(page * SIZE, page * SIZE + SIZE - 1)
    if (error) return setError(friendlyErrorText(error, { source: 'action_log_screen', action: 'load', what: 'את היומן' }))
    setRows(data)
    setTotal(count ?? 0)
  }, [type, range, who, page, people])

  useEffect(() => { load() }, [load])

  const whoOf = (m: LogRow['metadata']) => {
    const email = typeof m?.email === 'string' ? m.email : ''
    if (!email) return <span className="sub">בלי כניסה</span>
    const name = people.get(email.toLowerCase())
    return name ? <>{name}</> : <bdi dir="ltr">{email}</bdi>
  }
  const filtered = type || who.trim() || range.days !== 30 || range.from || range.to

  return (
    <>
      <div className="s-head">
        <div>
          <h1 className="s-h1" ref={h1} tabIndex={-1}>יומן פעולות</h1>
          <p>מי עשתה מה, ומתי. רק את רואה את היומן הזה.</p>
        </div>
      </div>

      <div className="s-tools">
        <label className="s-field" htmlFor="lg-type">סוג
          <select id="lg-type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">כל הסוגים</option>
            {Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
          </select>
        </label>
        <RangePicker range={range} setRange={setRange} />
        <label className="s-field" htmlFor="lg-who">מי
          <input id="lg-who" type="search" value={who} onChange={(e) => setWho(e.target.value)} placeholder="שם או מייל" autoComplete="off" />
        </label>
        {filtered && <button className="s-btn link" type="button" onClick={() => { setType(''); setWho(''); setRange({ days: 30, from: '', to: '' }) }}>ניקוי הסינון</button>}
      </div>

      <div className="glass-card">
        {error ? (
          <div className="s-error" role="alert"><p>{error}</p><button className="s-btn" onClick={load}>לנסות שוב</button></div>
        ) : !rows ? (
          <p className="s-loading" role="status">טוענת את היומן…</p>
        ) : rows.length === 0 ? (
          <p className="s-empty">אין פעולות בתקופה הזו.</p>
        ) : (
          <table className="s-table s-log">
            <caption className="s-sr">הפעולות, מהחדשה לישנה</caption>
            <thead><tr><th scope="col">מתי</th><th scope="col">סוג</th><th scope="col">מי</th><th scope="col">פרטים</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const t = TYPES[r.event_type] ?? { label: r.event_type, cls: 'ev-other' }
                const what = typeof r.metadata?.what === 'string' ? r.metadata.what : ''
                return (
                  <Fragment key={r.id}>
                    <tr onClick={() => setOpen(open === r.id ? null : r.id)}>
                      <td><bdi dir="ltr">{stamp(r.created_at)}</bdi></td>
                      <td><span className={`s-badge ${t.cls}`}>{t.label}</span></td>
                      <td data-l="מי">{whoOf(r.metadata)}</td>
                      <td>
                        <button className="s-rowbtn" type="button" aria-expanded={open === r.id} onClick={(e) => { e.stopPropagation(); setOpen(open === r.id ? null : r.id) }}>
                          {what.length > 80 ? what.slice(0, 80) + '…' : what || 'פרטים'}
                        </button>
                      </td>
                    </tr>
                    {open === r.id && <tr className="s-logmore"><td colSpan={4}><pre dir="ltr">{JSON.stringify(r.metadata, null, 2)}</pre></td></tr>}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        )}
        {rows && rows.length > 0 && <Pager page={page} size={SIZE} total={total} setPage={setPage} what="היומן" />}
      </div>
    </>
  )
}

// ---------------------------------------------------------------- יומן שגיאות

type ErrRow = {
  id: string; created_at: string; source: string; level: 'error' | 'warning'; error_message: string; error_type: string | null
  stack_trace: string | null; url: string | null; user_name_snapshot: string | null; user_agent: string | null; context: unknown
}

export function ErrorLogPage() {
  const SIZE = 50
  const [rows, setRows] = useState<ErrRow[] | null>(null)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')
  const [range, setRange] = useState<Range>({ days: 30, from: '', to: '' })
  const [level, setLevel] = useState('')
  const [source, setSource] = useState('')
  const [text, setText] = useState('')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const [ask, setAsk] = useState<null | { one: ErrRow } | 'old'>(null)
  const toast = useToast()
  const h1 = useRef<HTMLHeadingElement>(null)

  useEffect(() => { document.title = 'יומן שגיאות · פרשה בהפסקה'; h1.current?.focus() }, [])
  useEffect(() => setPage(0), [range, level, source, text])

  const load = useCallback(async () => {
    setError('')
    let q = supabase.from('error_log').select('*', { count: 'exact' })
    const b = bounds(range)
    if (b.gte) q = q.gte('created_at', b.gte)
    if (b.lt) q = q.lt('created_at', b.lt)
    if (level) q = q.eq('level', level)
    if (clean(source)) q = q.ilike('source', `%${clean(source)}%`)
    if (clean(text)) q = q.ilike('error_message', `%${clean(text)}%`)
    const { data, count, error } = await q.order('created_at', { ascending: false }).range(page * SIZE, page * SIZE + SIZE - 1)
    if (error) return setError(friendlyErrorText(error, { source: 'error_log_screen', action: 'load', what: 'את היומן' }))
    setRows(data)
    setTotal(count ?? 0)
  }, [range, level, source, text, page])

  useEffect(() => { load() }, [load])

  const details = useMemo(() => (r: ErrRow) => JSON.stringify({
    url: r.url, user: r.user_name_snapshot, browser: r.user_agent, type: r.error_type, context: r.context, stack: r.stack_trace,
  }, null, 2), [])

  return (
    <>
      <div className="s-head">
        <div>
          <h1 className="s-h1" ref={h1} tabIndex={-1}>יומן שגיאות</h1>
          <p>כל שגיאה בייצור, גם כזו שאף אחת לא ראתה. המסך הזה לא בתפריט, בכוונה.</p>
        </div>
        <button className="s-btn" type="button" onClick={() => setAsk('old')}>ניקוי שורות ישנות</button>
      </div>

      <div className="s-tools">
        <RangePicker range={range} setRange={setRange} />
        <label className="s-field" htmlFor="er-level">רמה
          <select id="er-level" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">הכול</option><option value="error">שגיאה</option><option value="warning">אזהרה</option>
          </select>
        </label>
        <label className="s-field" htmlFor="er-src">מקור<input id="er-src" type="search" dir="ltr" value={source} onChange={(e) => setSource(e.target.value)} autoComplete="off" /></label>
        <label className="s-field" htmlFor="er-q">חיפוש בהודעה<input id="er-q" type="search" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" /></label>
      </div>

      <div className="glass-card">
        {error ? (
          <div className="s-error" role="alert"><p>{error}</p><button className="s-btn" onClick={load}>לנסות שוב</button></div>
        ) : !rows ? (
          <p className="s-loading" role="status">טוענת את היומן…</p>
        ) : rows.length === 0 ? (
          <p className="s-empty">אין שגיאות בתקופה הזו.</p>
        ) : (
          <table className="s-table s-log">
            <caption className="s-sr">השגיאות, מהחדשה לישנה</caption>
            <thead><tr><th scope="col">מתי</th><th scope="col">רמה</th><th scope="col">מקור</th><th scope="col">הודעה</th><th scope="col"><span className="s-sr">מחיקה</span></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <Fragment key={r.id}>
                  <tr onClick={() => setOpen(open === r.id ? null : r.id)}>
                    <td><bdi dir="ltr">{stamp(r.created_at)}</bdi></td>
                    <td><span className={`s-badge ${r.level === 'error' ? 'ev-del' : 'ev-upd'}`}>{r.level === 'error' ? 'שגיאה' : 'אזהרה'}</span></td>
                    <td data-l="מקור"><bdi dir="ltr">{r.source}</bdi></td>
                    <td>
                      <button className="s-rowbtn" type="button" aria-expanded={open === r.id} onClick={(e) => { e.stopPropagation(); setOpen(open === r.id ? null : r.id) }}>
                        <bdi>{r.error_message.length > 100 ? r.error_message.slice(0, 100) + '…' : r.error_message}</bdi>
                      </button>
                    </td>
                    <td><button className="s-btn small" type="button" onClick={(e) => { e.stopPropagation(); setAsk({ one: r }) }}>מחיקה</button></td>
                  </tr>
                  {open === r.id && <tr className="s-logmore"><td colSpan={5}><pre dir="ltr">{details(r)}</pre></td></tr>}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
        {rows && rows.length > 0 && <Pager page={page} size={SIZE} total={total} setPage={setPage} what="היומן" />}
      </div>

      {ask && (
        <Dialog title={ask === 'old' ? 'למחוק את השורות הישנות?' : 'למחוק את השורה?'} okText="מחיקה" danger onClose={() => setAsk(null)}
          onSubmit={async () => {
            const res = ask === 'old'
              ? await supabase.from('error_log').delete().lt('created_at', new Date(Date.now() - 30 * DAY).toISOString()).select('id')
              : await supabase.from('error_log').delete().eq('id', ask.one.id).select('id')
            if (res.error) return friendlyErrorText(res.error, { source: 'error_log_screen', action: 'delete', what: 'את השורות' })
            const n = res.data?.length ?? 0
            void logEvent('admin_action', { table: 'error_log', what: ask === 'old' ? `ניקוי יומן השגיאות: ${n} שורות מעל 30 יום` : 'מחיקת שורה מיומן השגיאות', count: n })
            toast(ask === 'old' ? (n ? `${n} שורות נמחקו.` : 'אין שורות מעל 30 יום.') : 'השורה נמחקה.')
            await load()
          }}>
          <p>{ask === 'old' ? 'יימחקו כל השגיאות שנרשמו לפני יותר מ־30 יום. אי אפשר לבטל את זה.' : 'אי אפשר לבטל את זה.'}</p>
        </Dialog>
      )}
    </>
  )
}

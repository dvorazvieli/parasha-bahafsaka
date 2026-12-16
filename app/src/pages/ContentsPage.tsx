// תכנים (owner): every parasha by book, with its active content or "חסר תוכן".
// On top: this week's parasha and next week's (computed from the Hebrew calendar).
import { friendlyErrorText } from '../lib/error-logging/friendly-error'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Dialog } from '../components/Dialog'
import { Icon } from '../components/Icon'
import { FieldError, focusFirst, invalid } from '../components/FieldError'
import { Poster } from '../components/Poster'
import { useToast } from '../components/Toast'
import { cleanOldVersions, kindOf, matchParasha, oldVersions, replaceContent, restorePrevious, signedUrl } from '../lib/contents'
import { gb, storageStatus } from '../lib/files'
import { dayMonth, thisAndNext, type Week } from '../lib/parasha'
import { fmt, today } from '../lib/schools'
import { supabase } from '../lib/supabase'
import { BOOKS, type Content, type Parasha } from '../lib/types'
import { hasErrors, isMedia, LIMITS, tooBig, validateBulk, validateUpload, type Errors } from '../lib/validation'

type Modal =
  | { type: 'upload'; parasha: Parasha }
  | { type: 'restore'; parasha: Parasha }
  | { type: 'bulk'; all: boolean }
  | { type: 'view'; parasha: Parasha; url: string; kind: 'video' | 'image' }
  | { type: 'clean' }
  | null

const date = (iso: string) => fmt(iso.slice(0, 10))

export function ContentsPage() {
  const [parashot, setParashot] = useState<Parasha[] | null>(null)
  const [contents, setContents] = useState<Content[]>([])
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [book, setBook] = useState<string>('all')
  const [modal, setModal] = useState<Modal>(null)
  const [space, setSpace] = useState<{ used: number; limit: number } | null>(null)
  const toast = useToast()
  const h1 = useRef<HTMLHeadingElement>(null)
  const [thisWeek, nextWeek] = useMemo(() => thisAndNext(today()), [])

  const load = useCallback(async () => {
    setError('')
    const [p, c] = await Promise.all([
      supabase.from('parashot').select('*').order('id'),
      supabase.from('contents').select('*').order('uploaded_at', { ascending: false }),
    ])
    if (p.error || c.error) return setError(friendlyErrorText(p.error ?? c.error, { source: 'contents_screen', action: 'load', what: 'את התכנים' }))
    setParashot(p.data)
    setContents(c.data)
    storageStatus().then(setSpace).catch(() => setSpace(null)) // the bar is extra: the screen works without it
  }, [])

  useEffect(() => {
    document.title = 'תכנים · פרשה בהפסקה'
    h1.current?.focus()
    load()
  }, [load])

  const active = useMemo(() => new Map(contents.filter((c) => c.is_active).map((c) => [c.parasha_id, c])), [contents])
  const previous = (id: number) => contents.find((c) => c.parasha_id === id && !c.is_active) // newest first
  const byId = useMemo(() => new Map((parashot ?? []).map((p) => [p.id, p])), [parashot])

  async function view(p: Parasha) {
    const c = active.get(p.id)
    if (!c?.file_path) return
    try { setModal({ type: 'view', parasha: p, url: await signedUrl(c.file_path), kind: c.kind }) }
    catch (e) { toast(friendlyErrorText(e, { source: 'contents_screen', action: 'load', what: 'את הקובץ' })) }
  }

  if (error) return (
    <div className="s-error glass-card" role="alert">
      <p>{error}</p>
      <button className="s-btn" onClick={load}>לנסות שוב</button>
    </div>
  )

  const head = (
    <div className="s-head">
      <div>
        <h1 className="s-h1" ref={h1} tabIndex={-1}>תכנים</h1>
        {parashot && <p>{active.size} מתוך {parashot.length} פרשות עם תוכן. המערכת בוחרת לבד את התוכן של כל שבוע.</p>}
      </div>
      <div className="s-actions">
        <button className="s-btn" onClick={() => setModal({ type: 'bulk', all: false })}>החלפת חומש שלם</button>
        <button className="s-btn" onClick={() => setModal({ type: 'bulk', all: true })}>החלפת כל התכנים</button>
      </div>
    </div>
  )
  if (!parashot) return <>{head}<p className="s-loading" role="status">טוענת את התכנים…</p></>

  const old = oldVersions(contents)
  const pct = space && space.limit ? Math.min(100, Math.round((space.used / space.limit) * 100)) : 0
  const full = !!space && space.used >= space.limit * 0.98
  const near = !!space && !full && pct >= 80
  const storageCard = space && (
    <div className={`glass-card s-storage ${full ? 'full' : near ? 'near' : ''}`} role={full || near ? 'alert' : undefined}>
      <div className="top">
        <b>מקום לקבצים</b>
        <span>{gb(space.used)} מתוך {gb(space.limit)}GB ({pct}%)</span>
      </div>
      <div className="bar" role="progressbar" aria-label="מקום לקבצים" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div>
      {(full || near) && (
        <div className="msg">
          <p>{full
            ? <><b>המקום לקבצים נגמר, ולכן אי אפשר להעלות עוד.</b> כדי להעלות, צריך קודם לפנות מקום.</>
            : <>המקום לקבצים עומד להיגמר. כשיגמר, לא יהיה אפשר להעלות עוד.</>}</p>
          <p>אפשר למחוק גרסאות ישנות שהוחלפו, ולייצא סרטונים במשקל נמוך יותר. עוד מקום עולה בערך $0.0185 לג׳יגה בחודש, דרך SmartZip.</p>
          {old.length > 0 && <button className="s-btn small" onClick={() => setModal({ type: 'clean' })}>ניקוי גרסאות ישנות ({old.length})</button>}
        </div>
      )}
    </div>
  )

  const missingNext = nextWeek.ids.length > 0 && !nextWeek.ids.some((id) => active.has(id))
  const names = (w: Week) => w.ids.map((id) => byId.get(id)?.name).join('־')

  const weekCard = (w: Week, label: string) => {
    const p = byId.get(w.ids[0])
    const c = w.ids.map((id) => active.get(id)).find(Boolean)
    return (
      <div className="glass-card" key={label}>
        {p ? <Poster id={p.id} name={names(w)} content={c} /> : <div className="s-poster none" role="img" aria-label="שבת של חג"><b>חג</b></div>}
        <div>
          <div className="lbl">{label} · שבת {dayMonth(w.shabbat)}</div>
          <h2>{p ? `פרשת ${names(w)}` : 'שבת של חג, בלי פרשה רגילה'}</h2>
          {p && (
            <>
              <div className="meta">{c ? <><span className="s-badge has">יש תוכן</span>{c.description}</> : <span className="s-badge missing">חסר תוכן</span>}</div>
              <button className={`s-btn small ${c ? '' : 'primary'}`} onClick={() => setModal({ type: 'upload', parasha: p })}>
                <Icon name="up" />{c ? 'החלפה' : 'העלאת תוכן'}
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  const query = q.trim()
  const books = BOOKS.map((b) => ({ b, rows: parashot.filter((p) => p.book === b && (!query || p.name.includes(query))) }))
    .filter(({ b, rows }) => (book === 'all' || book === b) && rows.length)

  return (
    <>
      {head}
      {storageCard}
      {missingNext && (
        <div className="s-banner"><Icon name="cal" /><span>לפרשת <b>{names(nextWeek)}</b>, בשבוע הבא, עוד אין תוכן.</span></div>
      )}
      <div className="s-now">{weekCard(thisWeek, 'השבוע')}{weekCard(nextWeek, 'השבוע הבא')}</div>

      <div className="s-tools">
        <label className="s-field" htmlFor="c-q">
          חיפוש פרשה
          <input id="c-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="למשל: וישב" autoComplete="off" />
        </label>
        <fieldset className="s-chips">
          <legend>סינון לפי חומש</legend>
          {['all', ...BOOKS].map((b) => (
            <button key={b} type="button" aria-pressed={book === b} onClick={() => setBook(b)}>{b === 'all' ? 'הכל' : b}</button>
          ))}
        </fieldset>
      </div>

      {books.length === 0 ? (
        <div className="glass-card s-empty">לא נמצאה פרשה בשם "{query}".</div>
      ) : books.map(({ b, rows }) => {
        const miss = rows.filter((p) => !active.has(p.id)).length
        return (
          <section className="s-book glass-card" key={b} aria-label={`חומש ${b}`}>
            <h2>חומש {b}<span>{miss ? `${miss} חסרים` : 'הכל מוכן'}</span></h2>
            {rows.map((p) => {
              const c = active.get(p.id)
              const prev = previous(p.id)
              const isThis = thisWeek.ids.includes(p.id)
              return (
                <div className={`s-row ${isThis ? 'this' : ''}`} key={p.id}>
                  <Poster id={p.id} name={p.name} content={c} />
                  <div>
                    <h3>{p.name} {isThis && <span className="s-badge soon">השבוע</span>}</h3>
                    <div className="d">
                      {c ? <>{c.description} · {c.kind === 'image' ? 'תמונה' : `סרטון${c.duration ? ' ' + c.duration : ''}`} · הועלה {date(c.uploaded_at)}</> : 'עוד לא הועלה תוכן'}
                      {c && prev && <span className="prev"> (יש גרסה קודמת מ־{date(prev.uploaded_at)})</span>}
                    </div>
                  </div>
                  {c ? <span className="s-badge has">יש תוכן</span> : <span className="s-badge missing">חסר תוכן</span>}
                  <div className="btns">
                    {c?.file_path && <button className="s-btn small" onClick={() => view(p)} aria-label={`צפייה בתוכן של פרשת ${p.name}`}>צפייה</button>}
                    {c && prev && <button className="s-btn small" onClick={() => setModal({ type: 'restore', parasha: p })} aria-label={`חזרה לתוכן הקודם של פרשת ${p.name}`}>חזרה לקודם</button>}
                    <button className={`s-btn small ${c ? '' : 'primary'}`} onClick={() => setModal({ type: 'upload', parasha: p })} aria-label={`${c ? 'החלפת' : 'העלאת'} תוכן לפרשת ${p.name}`}>
                      <Icon name="up" />{c ? 'החלפה' : 'העלאה'}
                    </button>
                  </div>
                </div>
              )
            })}
          </section>
        )
      })}

      {modal?.type === 'upload' && (
        <UploadDialog parasha={modal.parasha} current={active.get(modal.parasha.id)} onClose={() => setModal(null)}
          onDone={async () => { await load(); toast(`התוכן של פרשת ${modal.parasha.name} נשמר.`) }} />
      )}
      {modal?.type === 'restore' && (() => {
        const cur = active.get(modal.parasha.id)!, prev = previous(modal.parasha.id)!
        return (
          <Dialog title={`חזרה לתוכן הקודם של פרשת ${modal.parasha.name}?`} okText="חזרה לקודם" onClose={() => setModal(null)}
            onSubmit={async () => { await restorePrevious(cur, prev); await load(); toast(`פרשת ${modal.parasha.name} חזרה לתוכן הקודם.`) }}>
            <p>יחזור: "{prev.description}" (מ־{date(prev.uploaded_at)}). התוכן הנוכחי יישמר כגרסה קודמת.</p>
          </Dialog>
        )
      })()}
      {modal?.type === 'bulk' && (
        <BulkDialog all={modal.all} parashot={parashot} active={active} onClose={() => setModal(null)}
          onDone={async (msg) => { await load(); toast(msg) }} />
      )}
      {modal?.type === 'clean' && (
        <Dialog title="ניקוי גרסאות ישנות?" okText="מחיקה לצמיתות" onClose={() => setModal(null)}
          onSubmit={async () => { const n = await cleanOldVersions(contents); await load(); toast(`${n} גרסאות ישנות נמחקו, והמקום התפנה.`) }}>
          <p>יימחקו {old.length} גרסאות קודמות, שתוכן חדש כבר החליף. אחרי המחיקה אי אפשר לחזור אליהן.</p>
          <p>התוכן הנוכחי של כל פרשה לא נמחק.</p>
        </Dialog>
      )}
      {modal?.type === 'view' && (
        <Dialog title={`פרשת ${modal.parasha.name}`} okText="סגירה" noCancel onClose={() => setModal(null)} onSubmit={() => {}}>
          {modal.kind === 'video'
            ? <video src={modal.url} controls style={{ width: '100%', borderRadius: 12 }} />
            : <img src={modal.url} alt={`התוכן של פרשת ${modal.parasha.name}`} style={{ width: '100%', borderRadius: 12 }} />}
        </Dialog>
      )}
    </>
  )
}

function UploadDialog({ parasha, current, onClose, onDone }: { parasha: Parasha; current?: Content; onClose: () => void; onDone: () => Promise<void> }) {
  const [errs, setErrs] = useState<Errors<'file' | 'desc'>>({})
  const [pct, setPct] = useState<number | null>(null)
  return (
    <Dialog title={`${current ? 'החלפת' : 'העלאת'} תוכן: פרשת ${parasha.name}`} okText="שמירה" onClose={onClose}
      onSubmit={async (f) => {
        const input = f.elements.namedItem('file') as HTMLInputElement
        const file = input.files?.[0]
        const typed = (f.elements.namedItem('desc') as HTMLInputElement).value.trim()
        const e = validateUpload({ file, desc: typed })
        setErrs(e)
        if (hasErrors(e) || !file) { focusFirst(f, e); return false }
        const desc = typed || file.name.replace(/\.[^.]+$/, '').slice(0, LIMITS.desc)
        setPct(0)
        try { await replaceContent(parasha.id, file, desc, current, setPct) } finally { setPct(null) }
        await onDone()
      }}>
      <label className="s-field" htmlFor="u-file">
        הקובץ
        <input id="u-file" name="file" type="file" accept="video/*,image/*" {...invalid('u-file', errs.file)} />
        <FieldError id="u-file" msg={errs.file} />
        <small>סרטון (MP4, WEBM, MOV) או תמונה (JPG, PNG, WEBP), עד 1GB. הסוג נקבע לפי הקובץ.</small>
      </label>
      <label className="s-field" htmlFor="u-desc">
        תיאור קצר
        <input id="u-desc" name="desc" defaultValue={current?.description ?? ''} placeholder="למשל: יוסף והכתונת" {...invalid('u-desc', errs.desc)} />
        <FieldError id="u-desc" msg={errs.desc} />
      </label>
      {current && <p>התוכן הנוכחי נשמר כגרסה קודמת, ואפשר לחזור אליו.</p>}
      {pct !== null && <p role="status">מעלה… {pct}%</p>}
    </Dialog>
  )
}

function BulkDialog({ all, parashot, active, onClose, onDone }: {
  all: boolean; parashot: Parasha[]; active: Map<number, Content>; onClose: () => void; onDone: (msg: string) => Promise<void>
}) {
  const [progress, setProgress] = useState('')
  const [err, setErr] = useState('')
  return (
    <Dialog title={all ? 'החלפת כל התכנים' : 'החלפת חומש שלם'} okText="החלפה" onClose={onClose}
      onSubmit={async (f) => {
        const input = f.elements.namedItem('files') as HTMLInputElement
        const files = [...(input.files ?? [])]
        const scope = all ? parashot : parashot.filter((p) => p.book === (f.elements.namedItem('book') as HTMLSelectElement).value)
        const matched = files.map((file) => ({ file, p: matchParasha(file.name, scope) }))
        const bad = matched.filter((m) => !m.p || !kindOf(m.file) || !isMedia(m.file) || tooBig(m.file)).map((m) => m.file.name)
        const msg = validateBulk(files.length, bad, all).files ?? ''
        setErr(msg)
        if (msg) { input.focus(); return false }
        for (const [i, m] of matched.entries()) {
          setProgress(`מעלה ${i + 1} מתוך ${matched.length}: ${m.p!.name}`)
          await replaceContent(m.p!.id, m.file, `תוכן חדש לפרשת ${m.p!.name}`, active.get(m.p!.id),
            (pct) => setProgress(`מעלה ${i + 1} מתוך ${matched.length}: ${m.p!.name} (${pct}%)`))
        }
        await onDone(`${matched.length} פרשות קיבלו תוכן חדש.`)
      }}>
      {all
        ? <p>כל קובץ מחליף את התוכן של הפרשה שבשם שלו, בכל החומשים. למשל בתחילת שנה.</p>
        : (
          <label className="s-field" htmlFor="b-book">
            חומש
            <select id="b-book" name="book">{BOOKS.map((b) => <option key={b} value={b}>{b}</option>)}</select>
          </label>
        )}
      <label className="s-field" htmlFor="b-files">
        הקבצים
        <input id="b-files" name="files" type="file" accept="video/*,image/*" multiple {...invalid('b-files', err)} />
        <FieldError id="b-files" msg={err} />
        <small>שם כל קובץ הוא שם הפרשה, למשל "וישב.mp4". התכנים הנוכחיים נשמרים כגרסה קודמת.</small>
      </label>
      <p role="status">{progress}</p>
    </Dialog>
  )
}

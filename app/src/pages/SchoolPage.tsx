// כרטיס בית ספר (owner), a separate screen with its own address: details, authorized emails,
// edit, extend the subscription, delete (asks first).
import { friendlyErrorText } from '../lib/error-logging/friendly-error'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Dialog } from '../components/Dialog'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { FieldError, invalid } from '../components/FieldError'
import { fmt, fromIso, toIso } from '../lib/schools'
import { validateExtend, validateNewEmail } from '../lib/validation'
import { logEvent } from '../lib/log-event'
import { supabase } from '../lib/supabase'
import type { SchoolInput, SchoolWithEmails } from '../lib/types'
import { SchoolForm } from './SchoolForm'
import { StatusBadges } from './StatusBadges'

type Modal = null | 'edit' | 'extend' | 'delete'

export function SchoolPage() {
  const id = Number(useParams().id)
  const [school, setSchool] = useState<SchoolWithEmails | null | undefined>(undefined) // undefined = loading, null = not found
  const [error, setError] = useState('')
  const [modal, setModal] = useState<Modal>(null)
  const [mail, setMail] = useState('')
  const [mailErr, setMailErr] = useState('')
  const toast = useToast()
  const navigate = useNavigate()
  const h1 = useRef<HTMLHeadingElement>(null)

  const load = useCallback(async () => {
    setError('')
    const { data, error } = await supabase.from('schools').select('*, school_emails(*)').eq('id', id).maybeSingle()
    if (error) setError(friendlyErrorText(error, { source: 'school_card', action: 'load', what: 'את בית הספר' }))
    else {
      if (data) data.school_emails.sort((a: { id: number }, b: { id: number }) => a.id - b.id)
      setSchool(data)
    }
  }, [id])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (school) {
      document.title = `${school.name} · פרשה בהפסקה`
      if (document.activeElement === document.body) h1.current?.focus()
    }
  }, [school])

  async function save(data: SchoolInput) {
    const { error } = await supabase.from('schools').update(data).eq('id', id)
    if (error) return friendlyErrorText(error, { source: 'school_card', action: 'save', what: 'את הפרטים' })
    void logEvent('record_updated', { table: 'schools', record_id: id, what: `עריכת פרטים: ${school?.name ?? ''}`, fields: Object.keys(data) })
    await load()
    toast('הפרטים נשמרו.')
  }

  async function addMail(e: FormEvent) {
    e.preventDefault()
    const m = mail.trim().toLowerCase()
    const bad = validateNewEmail(m, school?.school_emails.map((x) => x.email) ?? []).email
    if (bad) return setMailErr(bad)
    const { error } = await supabase.from('school_emails').insert({ school_id: id, email: m })
    if (error) return setMailErr(error.message.includes('duplicate') ? 'המייל הזה כבר רשום, כאן או בבית ספר אחר.' : friendlyErrorText(error, { source: 'school_card', action: 'save', what: 'את המייל' }))
    void logEvent('record_created', { table: 'school_emails', record_id: id, what: `מייל של נציגה נוסף ל${school?.name ?? ''}` })
    setMail('')
    setMailErr('')
    await load()
    toast(`המייל ${m} נוסף.`)
  }

  async function removeMail(mailId: number, m: string) {
    const { error } = await supabase.from('school_emails').delete().eq('id', mailId)
    if (error) return toast(friendlyErrorText(error, { source: 'school_card', action: 'delete', what: 'את המייל' }))
    void logEvent('record_deleted', { table: 'school_emails', record_id: mailId, what: `מייל של נציגה הוסר מ${school?.name ?? ''}` })
    await load()
    toast(`המייל ${m} הוסר.`)
  }

  if (error) return (
    <div className="s-error glass-card" role="alert">
      <p>{error}</p>
      <button className="s-btn" onClick={load}>לנסות שוב</button>
    </div>
  )
  if (school === undefined) return <p className="s-loading" role="status">טוענת…</p>
  if (school === null) return (
    <>
      <Link className="s-back" to="/schools">→ כל בתי הספר</Link>
      <div className="s-stop glass-card">
        <h1 className="s-h1">בית הספר לא נמצא</h1>
        <p>אולי הוא נמחק.</p>
        <Link className="s-btn" to="/schools">לרשימת בתי הספר</Link>
      </div>
    </>
  )

  const s = school
  return (
    <>
      <Link className="s-back" to="/schools">→ כל בתי הספר</Link>
      <div className="s-head">
        <div>
          <h1 className="s-h1" ref={h1} tabIndex={-1}>{s.name}</h1>
          <div className="s-actions" style={{ marginTop: 8 }}><StatusBadges school={s} /></div>
        </div>
        <div className="s-actions">
          <button className="s-btn" onClick={() => setModal('edit')}><Icon name="edit" />עריכת פרטים</button>
          <button className="s-btn primary" onClick={() => setModal('extend')}><Icon name="cal" />הארכת מנוי</button>
        </div>
      </div>

      <div className="s-card">
        <section className="glass-card" aria-labelledby="det-h">
          <h2 id="det-h">פרטים</h2>
          <dl className="s-dl">
            <dt>עיר</dt><dd>{s.city || '—'}</dd>
            <dt>איש קשר</dt><dd>{s.contact_name || '—'}</dd>
            <dt>טלפון</dt><dd>{s.phone ? <a href={`tel:${s.phone}`} dir="ltr">{s.phone}</a> : '—'}</dd>
            <dt>תחילת המנוי</dt><dd>{fmt(s.start_date)}</dd>
            <dt>סיום המנוי</dt><dd>{fmt(s.end_date)}{s.is_trial ? ' (ניסיון)' : ''}</dd>
            <dt>הערות</dt><dd>{s.notes || '—'}</dd>
          </dl>
          <div className="s-zone">
            <p>מחיקה מוציאה את בית הספר מהרשימה, והמיילים שלו לא יוכלו להיכנס.</p>
            <button className="s-btn danger" onClick={() => setModal('delete')}>מחיקת בית הספר</button>
          </div>
        </section>

        <section className="glass-card" aria-labelledby="mail-h">
          <h2 id="mail-h">מיילים מורשים לכניסה</h2>
          {s.school_emails.length ? (
            <ul className="s-mails">
              {s.school_emails.map((m) => (
                <li key={m.id}>
                  <span>{m.email}{m.label ? ` · ${m.label}` : ''}{m.is_active === false ? ' · הגישה כבויה' : ''}</span>
                  <button className="s-x" onClick={() => removeMail(m.id, m.email)} aria-label={`הסרת המייל ${m.email}`}><Icon name="x" /></button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="s-empty" style={{ padding: '10px 0' }}>אין מיילים. אף אחת לא יכולה להיכנס בשם בית הספר.</p>
          )}
          <form className="s-add" onSubmit={addMail} noValidate>
            <label className="s-field" htmlFor="new-mail">
              מייל חדש
              <input id="new-mail" type="email" dir="ltr" autoComplete="off" value={mail} {...invalid('new-mail', mailErr)}
                onChange={(e) => { setMail(e.target.value); setMailErr('') }} />
            </label>
            <button className="s-btn" type="submit"><Icon name="plus" />הוספה</button>
          </form>
          <p id="new-mail-err" role="alert" style={{ color: '#ffb3d4', marginTop: 8, fontSize: '.9rem' }}>{mailErr}</p>
        </section>
      </div>

      {modal === 'edit' && <SchoolForm school={s} onClose={() => setModal(null)} onSave={save} />}

      {modal === 'extend' && (
        <ExtendDialog end={s.end_date} trial={s.is_trial} onClose={() => setModal(null)}
          onSave={async (end, endTrial) => {
            const { error } = await supabase.from('schools').update({ end_date: end, is_trial: endTrial ? false : s.is_trial }).eq('id', id)
            if (error) return friendlyErrorText(error, { source: 'school_card', action: 'save', what: 'את המנוי' })
            void logEvent('record_updated', { table: 'schools', record_id: id, what: `המנוי של ${s.name} הוארך עד ${fmt(end)}`, fields: ['end_date', 'is_trial'] })
            await load()
            toast(`המנוי הוארך עד ${fmt(end)}.`)
          }} />
      )}

      {modal === 'delete' && (
        <Dialog title={`למחוק את ${s.name}?`} okText="מחיקה" danger onClose={() => setModal(null)}
          onSubmit={async () => {
            const { error } = await supabase.from('schools').delete().eq('id', id)
            if (error) return friendlyErrorText(error, { source: 'school_card', action: 'delete', what: 'את בית הספר' })
            void logEvent('record_deleted', { table: 'schools', record_id: id, what: `בית ספר נמחק: ${s.name}` })
            toast(`${s.name} נמחק.`)
            navigate('/schools')
          }}>
          <p>בית הספר ייצא מהרשימה, ו־{s.school_emails.length} המיילים שלו לא יוכלו להיכנס יותר. אי אפשר לבטל את זה.</p>
        </Dialog>
      )}
    </>
  )
}

function ExtendDialog({ end, trial, onClose, onSave }: { end: string; trial: boolean; onClose: () => void; onSave: (end: string, endTrial: boolean) => Promise<string | void> }) {
  const [err, setErr] = useState('')
  const next = fromIso(end)
  next.setFullYear(next.getFullYear() + 1)
  return (
    <Dialog title="הארכת מנוי" okText="הארכה" onClose={onClose}
      onSubmit={(f) => {
        const input = f.elements.namedItem('end') as HTMLInputElement
        const bad = validateExtend(input.value, end).end ?? ''
        setErr(bad)
        if (bad) { input.focus(); return false }
        return onSave(input.value, !!(f.elements.namedItem('paid') as HTMLInputElement | null)?.checked)
      }}>
      <p>המנוי מסתיים עכשיו ב־{fmt(end)}.</p>
      <label className="s-field" htmlFor="e-end">
        סיום המנוי החדש
        <input id="e-end" name="end" type="date" defaultValue={toIso(next)} required {...invalid('e-end', err)} />
        <FieldError id="e-end" msg={err} />
      </label>
      {trial && <div className="s-radios"><label htmlFor="e-paid"><input id="e-paid" type="checkbox" name="paid" defaultChecked /> הניסיון הסתיים, וזה מנוי רגיל</label></div>}
    </Dialog>
  )
}

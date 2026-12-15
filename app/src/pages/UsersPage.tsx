// משתמשות (owner only): who may enter. Owners are in allowed_users; a representative is an email registered on a school.
// Adding, removing access and giving it back. No deleting. The invitation is a link the owner copies and sends herself.
import { friendlyErrorText } from '../lib/error-logging/friendly-error'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Dialog } from '../components/Dialog'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { FieldError, focusFirst, invalid } from '../components/FieldError'
import { hasErrors, validateUser, type Errors } from '../lib/validation'
import { logEvent } from '../lib/log-event'
import { supabase } from '../lib/supabase'

type Row = { key: string; table: 'allowed_users' | 'school_emails'; id: number; email: string; kind: string; detail: string; active: boolean }
type SchoolOpt = { id: number; name: string }

const LINK = `${window.location.origin}/contents`

function errText(error: { message: string }) {
  if (error.message.includes('last_owner')) return 'צריך להישאר לפחות בעלת עסק אחת פעילה.'
  if (error.message.includes('duplicate')) return 'המייל הזה כבר ברשימה.'
  return friendlyErrorText(error, { source: 'users_screen', action: 'save' })
}

export function UsersPage() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [schools, setSchools] = useState<SchoolOpt[]>([])
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [invite, setInvite] = useState('')
  const [errs, setErrs] = useState<Errors<'email' | 'school' | 'name'>>({})
  const toast = useToast()
  const h1 = useRef<HTMLHeadingElement>(null)

  const load = useCallback(async () => {
    setError('')
    const [o, r, s] = await Promise.all([
      supabase.from('allowed_users').select('id, email, full_name, is_active').order('id'),
      supabase.from('school_emails').select('id, email, label, is_active, schools(name)').order('id'),
      supabase.from('schools').select('id, name').order('name'),
    ])
    const err = o.error ?? r.error ?? s.error
    if (err) return setError(friendlyErrorText(err, { source: 'users_screen', action: 'load', what: 'את המשתמשות' }))
    setSchools(s.data ?? [])
    setRows([
      ...(o.data ?? []).map((u) => ({
        key: `o${u.id}`, table: 'allowed_users' as const, id: u.id, email: u.email, kind: 'בעלת העסק', detail: u.full_name ?? '', active: u.is_active,
      })),
      ...(r.data ?? []).map((m) => ({
        key: `r${m.id}`, table: 'school_emails' as const, id: m.id, email: m.email, kind: 'נציגת בית ספר',
        detail: [(m.schools as unknown as { name: string } | null)?.name, m.label].filter(Boolean).join(' · '), active: m.is_active,
      })),
    ])
  }, [])

  useEffect(() => {
    document.title = 'משתמשות · פרשה בהפסקה'
    h1.current?.focus()
    load()
  }, [load])

  async function toggle(r: Row) {
    const { data, error } = await supabase.from(r.table).update({ is_active: !r.active }).eq('id', r.id).select('id')
    if (error) return toast(errText(error))
    if (!data?.length) return toast('אין לך הרשאה לפעולה הזו.')
    void logEvent('admin_action', { table: r.table, record_id: r.id, what: r.active ? `הורדת גישה: ${r.kind}` : `החזרת גישה: ${r.kind}`, fields: ['is_active'] })
    toast(r.active ? `הגישה של ${r.email} הורדה.` : `הגישה של ${r.email} חזרה.`)
    load()
  }

  async function add(f: HTMLFormElement) {
    const v = (n: string) => ((f.elements.namedItem(n) as HTMLInputElement | HTMLSelectElement | null)?.value ?? '').trim()
    const email = v('email').toLowerCase()
    const e = validateUser({ email, kind: v('kind'), school: v('school'), name: v('name') }, rows ?? [])
    setErrs(e)
    if (hasErrors(e)) {
      focusFirst(f, e)
      return false
    }
    const res = v('kind') === 'owner'
      ? await supabase.from('allowed_users').insert({ email, full_name: v('name') || null, role: 'owner' })
      : await supabase.from('school_emails').insert({ email, school_id: Number(v('school')), label: v('name') })
    if (res.error) return errText(res.error)
    void logEvent('admin_action', { table: v('kind') === 'owner' ? 'allowed_users' : 'school_emails', what: v('kind') === 'owner' ? 'הוספת משתמשת: בעלת העסק' : 'הוספת משתמשת: נציגת בית ספר' })
    setInvite(email)
    load()
  }

  return (
    <>
      <div className="s-head">
        <div>
          <h1 className="s-h1" tabIndex={-1} ref={h1}>משתמשות</h1>
          <p>מי נכנסת למערכת. נציגה רואה רק את התוכן, וכשהמנוי של בית הספר שלה בתוקף.</p>
        </div>
        <button className="s-btn primary" onClick={() => { setErrs({}); setAdding(true) }}><Icon name="plus" />הוספת משתמשת</button>
      </div>

      <div className="glass-card">
        {error ? (
          <div className="s-error" role="alert">
            <p>{error}</p>
            <button className="s-btn" onClick={load}>לנסות שוב</button>
          </div>
        ) : !rows ? (
          <p className="s-loading" role="status">טוענת את המשתמשות…</p>
        ) : (
          <table className="s-table">
            <caption className="s-sr">רשימת המשתמשות</caption>
            <thead>
              <tr><th scope="col">מייל</th><th scope="col">סוג</th><th scope="col">מצב</th><th scope="col"><span className="s-sr">פעולה</span></th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td><bdi dir="ltr">{r.email}</bdi>{r.detail && <span className="sub">{r.detail}</span>}</td>
                  <td data-l="סוג">{r.kind}</td>
                  <td><span className={`s-badge ${r.active ? 'ok' : 'end'}`}>{r.active ? 'פעילה' : 'כבויה'}</span></td>
                  <td>
                    <button className="s-btn small" type="button" onClick={() => toggle(r)}>
                      {r.active ? 'הורדת גישה' : 'החזרת גישה'}<span className="s-sr"> של {r.email}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {adding && (
        <Dialog title="הוספת משתמשת" okText="הוספה" onClose={() => setAdding(false)} onSubmit={add}>
          <label className="s-field" htmlFor="u-email">מייל (של חשבון גוגל)<input id="u-email" name="email" type="email" dir="ltr" required autoComplete="off" {...invalid('u-email', errs.email)} /><FieldError id="u-email" msg={errs.email} /></label>
          <label className="s-field" htmlFor="u-kind">סוג
            <select id="u-kind" name="kind" defaultValue="rep">
              <option value="rep">נציגת בית ספר</option>
              <option value="owner">בעלת העסק</option>
            </select>
          </label>
          <label className="s-field" htmlFor="u-school">בית הספר (לנציגה)
            <select id="u-school" name="school" {...invalid('u-school', errs.school)}>{schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <FieldError id="u-school" msg={errs.school} />
          </label>
          <label className="s-field" htmlFor="u-name">שם או תפקיד (לא חובה)<input id="u-name" name="name" autoComplete="off" {...invalid('u-name', errs.name)} /><FieldError id="u-name" msg={errs.name} /></label>
        </Dialog>
      )}

      {invite && (
        <Dialog title="נוספה. עכשיו ההזמנה" okText="סגירה" noCancel onClose={() => setInvite('')} onSubmit={() => undefined}>
          <p>הקישור למערכת, לשלוח ל־<bdi dir="ltr">{invite}</bdi>. היא נכנסת עם חשבון הגוגל של המייל הזה.</p>
          <div className="s-add">
            <label className="s-field" htmlFor="u-link">הקישור<input id="u-link" readOnly dir="ltr" value={LINK} onFocus={(e) => e.currentTarget.select()} /></label>
            <button className="s-btn" type="button" onClick={() => navigator.clipboard.writeText(LINK).then(() => toast('הקישור הועתק.'))}>העתקה</button>
          </div>
        </Dialog>
      )}
    </>
  )
}

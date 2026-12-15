// בתי ספר (owner): the list with status and end date, search, and adding a school.
import { friendlyErrorText } from '../lib/error-logging/friendly-error'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { endsSoon, fmt, status } from '../lib/schools'
import { logEvent } from '../lib/log-event'
import { supabase } from '../lib/supabase'
import type { School, SchoolInput } from '../lib/types'
import { SchoolForm } from './SchoolForm'
import { StatusBadges } from './StatusBadges'

export function SchoolsPage() {
  const [schools, setSchools] = useState<School[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()
  const h1 = useRef<HTMLHeadingElement>(null)

  const load = useCallback(async () => {
    setError('')
    const { data, error } = await supabase.from('schools').select('*').order('end_date')
    if (error) setError(friendlyErrorText(error, { source: 'schools_screen', action: 'load', what: 'את בתי הספר' }))
    else setSchools(data)
  }, [])

  useEffect(() => {
    document.title = 'בתי ספר · פרשה בהפסקה'
    h1.current?.focus()
    load()
  }, [load])

  async function add(data: SchoolInput, emails: string[]) {
    const { data: row, error } = await supabase.from('schools').insert(data).select().single()
    if (error) return friendlyErrorText(error, { source: 'schools_screen', action: 'save', what: 'את בית הספר' })
    void logEvent('record_created', { table: 'schools', record_id: row.id, what: `בית ספר חדש: ${row.name}` })
    if (emails.length) {
      const { error: e2 } = await supabase.from('school_emails').insert(emails.map((email) => ({ school_id: row.id, email })))
      if (e2) {
        toast(`${row.name} נוסף, אבל המיילים לא נשמרו: ${e2.message.includes('duplicate') ? 'אחד מהם כבר רשום' : friendlyErrorText(e2, { source: 'schools_screen', action: 'save', what: 'את המיילים' })}`)
        navigate(`/schools/${row.id}`)
        return
      }
      void logEvent('record_created', { table: 'school_emails', record_id: row.id, what: `${emails.length} מיילים של נציגות ל${row.name}` })
    }
    toast(`${row.name} נוסף לרשימה.`)
    navigate(`/schools/${row.id}`)
  }

  const list = (schools ?? [])
    .filter((s) => !q.trim() || [s.name, s.city, s.contact_name].some((v) => v.includes(q.trim())))
    .sort((a, b) => Number(status(b) !== 'end') - Number(status(a) !== 'end') || a.end_date.localeCompare(b.end_date))
  const active = (schools ?? []).filter((s) => status(s) !== 'end').length
  const soonCount = (schools ?? []).filter(endsSoon).length

  return (
    <>
      <div className="s-head">
        <div>
          <h1 className="s-h1" ref={h1} tabIndex={-1}>בתי ספר</h1>
          {schools && <p>{schools.length} בתי ספר · {active} עם מנוי בתוקף{soonCount === 1 ? ' · אחד מסתיים בקרוב' : soonCount > 1 ? ` · ${soonCount} מסתיימים בקרוב` : ''}</p>}
        </div>
        <button className="s-btn primary" onClick={() => setAdding(true)}><Icon name="plus" />הוספת בית ספר</button>
      </div>

      <div className="s-tools">
        <label className="s-field" htmlFor="s-q">
          חיפוש
          <input id="s-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="שם, עיר או איש קשר" autoComplete="off" />
        </label>
      </div>

      <div className="glass-card">
        {error ? (
          <div className="s-error" role="alert">
            <p>לא הצלחתי לטעון את בתי הספר: {error}</p>
            <button className="s-btn" onClick={load}>לנסות שוב</button>
          </div>
        ) : !schools ? (
          <p className="s-loading" role="status">טוענת את בתי הספר…</p>
        ) : list.length === 0 ? (
          <p className="s-empty">{q.trim() ? `לא נמצא בית ספר עבור "${q.trim()}".` : 'עוד אין בתי ספר. אפשר להוסיף את הראשון.'}</p>
        ) : (
          <table className="s-table">
            <caption className="s-sr">רשימת בתי הספר</caption>
            <thead>
              <tr><th scope="col">בית הספר</th><th scope="col">איש קשר</th><th scope="col">סיום המנוי</th><th scope="col">מצב</th></tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} onClick={(e) => { if (!(e.target as HTMLElement).closest('a')) navigate(`/schools/${s.id}`) }}>
                  <td><Link to={`/schools/${s.id}`}>{s.name}</Link><span className="sub">{s.city}</span></td>
                  <td data-l="איש קשר">{s.contact_name}<span className="sub" dir="ltr" style={{ textAlign: 'right' }}>{s.phone}</span></td>
                  <td data-l="סיום המנוי">{fmt(s.end_date)}</td>
                  <td><div className="tags"><StatusBadges school={s} /></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {adding && <SchoolForm onClose={() => setAdding(false)} onSave={add} />}
    </>
  )
}

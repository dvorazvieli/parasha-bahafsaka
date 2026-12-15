// פניות (owner): leads from the home page form, newest first. Change status, or turn a lead into a school.
import { friendlyErrorText } from '../lib/error-logging/friendly-error'
import { logError } from '../lib/error-logging/log-error'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { fmt, toIso, today } from '../lib/schools'
import { logEvent } from '../lib/log-event'
import { supabase } from '../lib/supabase'
import type { Lead, LeadStatus, SchoolInput } from '../lib/types'
import { SchoolForm } from './SchoolForm'

const LABEL: Record<LeadStatus, string> = { new: 'חדשה', back: 'חזרתי', closed: 'נסגרה' }
const BADGE: Record<LeadStatus, string> = { new: 'new', back: 'back', closed: 'done' }

/** Tell the menu to refresh the count of new leads. */
export const leadsChanged = () => window.dispatchEvent(new Event('leads-changed'))

export function LeadsPage() {
  const [leads, setLeads] = useState<Lead[] | null>(null)
  const [schoolIds, setSchoolIds] = useState<Set<number>>(new Set())
  const [error, setError] = useState('')
  const [converting, setConverting] = useState<Lead | null>(null)
  const toast = useToast()
  const navigate = useNavigate()
  const h1 = useRef<HTMLHeadingElement>(null)

  const load = useCallback(async () => {
    setError('')
    const [l, s] = await Promise.all([
      supabase.from('leads').select('*').order('created_at', { ascending: false }).order('id', { ascending: false }),
      supabase.from('schools').select('id'),
    ])
    if (l.error || s.error) return setError(friendlyErrorText(l.error ?? s.error, { source: 'leads_screen', action: 'load', what: 'את הפניות' }))
    setLeads(l.data)
    setSchoolIds(new Set(s.data.map((x: { id: number }) => x.id)))
  }, [])

  useEffect(() => {
    document.title = 'פניות · פרשה בהפסקה'
    h1.current?.focus()
    load()
  }, [load])

  async function setStatus(lead: Lead, st: LeadStatus) {
    const { error } = await supabase.from('leads').update({ status: st }).eq('id', lead.id)
    if (error) return toast(friendlyErrorText(error, { source: 'leads_screen', action: 'save', what: 'את הסטטוס' }))
    void logEvent('record_updated', { table: 'leads', record_id: lead.id, what: `פנייה של ${lead.full_name}: ${LABEL[st]}`, fields: ['status'] })
    setLeads((ls) => ls!.map((x) => (x.id === lead.id ? { ...x, status: st } : x)))
    leadsChanged()
    toast(`הפנייה של ${lead.full_name}: ${LABEL[st]}.`)
  }

  async function convert(lead: Lead, data: SchoolInput, emails: string[]) {
    const { data: row, error } = await supabase.from('schools').insert(data).select().single()
    if (error) return friendlyErrorText(error, { source: 'leads_convert', action: 'save', what: 'את בית הספר' })
    void logEvent('record_created', { table: 'schools', record_id: row.id, what: `בית ספר מפנייה: ${row.name}`, lead_id: lead.id })
    if (emails.length) {
      const { error: e2 } = await supabase.from('school_emails').insert(emails.map((email) => ({ school_id: row.id, email })))
      if (!e2) void logEvent('record_created', { table: 'school_emails', record_id: row.id, what: `${emails.length} מיילים של נציגות ל${row.name}` })
      if (e2) toast(`בית הספר נוצר, אבל המיילים לא נשמרו: ${e2.message.includes('duplicate') ? 'אחד מהם כבר רשום' : friendlyErrorText(e2, { source: 'leads_convert', action: 'save', what: 'את המיילים' })}`)
    }
    const closed = await supabase.from('leads').update({ status: 'closed', school_id: row.id }).eq('id', lead.id)
    if (closed.error) void logError({ source: 'leads_convert', error: closed.error, context: { lead_id: lead.id } })
    else void logEvent('record_updated', { table: 'leads', record_id: lead.id, what: `פנייה של ${lead.full_name}: נסגרה`, fields: ['status', 'school_id'] })
    leadsChanged()
    if (!emails.length) toast(`${row.name} נוסף לבתי הספר.`)
    navigate(`/schools/${row.id}`)
  }

  const fresh = (leads ?? []).filter((l) => l.status === 'new').length

  return (
    <>
      <div className="s-head">
        <div>
          <h1 className="s-h1" ref={h1} tabIndex={-1}>פניות</h1>
          {leads && <p>מהטופס בדף הבית, מהחדשה לישנה. {fresh === 0 ? 'אין פניות חדשות.' : fresh === 1 ? 'פנייה חדשה אחת.' : `${fresh} חדשות.`}</p>}
        </div>
      </div>

      {error ? (
        <div className="s-error glass-card" role="alert">
          <p>{error}</p>
          <button className="s-btn" onClick={load}>לנסות שוב</button>
        </div>
      ) : !leads ? (
        <p className="s-loading" role="status">טוענת את הפניות…</p>
      ) : leads.length === 0 ? (
        <div className="glass-card s-empty">עוד אין פניות. כשמנהלת תשלח את הטופס בדף הבית, הפנייה תופיע כאן.</div>
      ) : (
        <div className="s-leads">
          {leads.map((l) => {
            const linked = l.school_id !== null && schoolIds.has(l.school_id)
            return (
              <article key={l.id} className={`s-lead glass-card ${l.status === 'new' ? 'is-new' : ''}`} aria-labelledby={`l-${l.id}`}>
                <div>
                  <h3 id={`l-${l.id}`}>{l.full_name} <span className={`s-badge ${BADGE[l.status]}`}>{LABEL[l.status]}</span></h3>
                  <div className="who">
                    <span>{l.school_name}</span>
                    <a href={`tel:${l.phone}`}>{l.phone}</a>
                    <a href={`mailto:${l.email}`}>{l.email}</a>
                    <span>התקבלה {fmt(l.created_at.slice(0, 10))}</span>
                  </div>
                  {l.message && <blockquote>{l.message}</blockquote>}
                </div>
                <div className="side">
                  <label className="s-field" htmlFor={`ls-${l.id}`}>
                    מצב
                    <select id={`ls-${l.id}`} value={l.status} onChange={(e) => setStatus(l, e.target.value as LeadStatus)}>
                      {(Object.keys(LABEL) as LeadStatus[]).map((k) => <option key={k} value={k}>{LABEL[k]}</option>)}
                    </select>
                  </label>
                  {linked ? (
                    <Link className="s-btn small" to={`/schools/${l.school_id}`}>לכרטיס בית הספר</Link>
                  ) : (
                    <button className="s-btn small" onClick={() => setConverting(l)}><Icon name="school" />הפיכה לבית ספר</button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {converting && (
        <SchoolForm
          title="הפיכת הפנייה לבית ספר"
          initial={{
            name: converting.school_name, contact_name: converting.full_name, phone: converting.phone,
            emails: [converting.email.toLowerCase()], is_trial: true,
            start_date: toIso(today()), notes: converting.message ? 'מהפנייה: ' + converting.message : '',
          }}
          onClose={() => setConverting(null)}
          onSave={(data, emails) => convert(converting, data, emails)}
        />
      )}
    </>
  )
}

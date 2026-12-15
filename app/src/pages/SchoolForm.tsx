// Add or edit a school, in a modal. On add, the authorized emails are entered too (one per line).
import { useState } from 'react'
import { Dialog } from '../components/Dialog'
import { FieldError, focusFirst, invalid } from '../components/FieldError'
import { toIso, today } from '../lib/schools'
import type { School, SchoolInput } from '../lib/types'
import { hasErrors, parseEmails, validateSchool, type Errors, type SchoolFields } from '../lib/validation'

type Props = {
  school?: School
  /** Prefill for a new school (e.g. from a lead). */
  initial?: Partial<SchoolInput> & { emails?: string[] }
  title?: string
  onClose: () => void
  onSave: (data: SchoolInput, emails: string[]) => Promise<string | void>
}

function Field({ id, label, value, err, type = 'text', ltr }: { id: string; label: string; value: string; err?: string; type?: string; ltr?: boolean }) {
  return (
    <label className="s-field" htmlFor={`d-${id}`}>
      {label}
      <input id={`d-${id}`} name={id} type={type} defaultValue={value} required dir={ltr ? 'ltr' : undefined} {...invalid(`d-${id}`, err)} />
      <FieldError id={`d-${id}`} msg={err} />
    </label>
  )
}

export function SchoolForm({ school, initial, title, onClose, onSave }: Props) {
  const nextAug = toIso(new Date(today().getMonth() >= 8 ? today().getFullYear() + 1 : today().getFullYear(), 7, 31))
  const v = school ?? { name: '', city: '', contact_name: '', phone: '', start_date: toIso(today()), end_date: nextAug, is_trial: false, notes: '', ...initial }

  const [errs, setErrs] = useState<Errors<keyof SchoolFields>>({})

  async function submit(f: HTMLFormElement) {
    const val = (n: string) => ((f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? '').trim()
    const fields: SchoolFields = {
      name: val('name'), city: val('city'), contact_name: val('contact_name'), phone: val('phone'),
      start_date: val('start_date'), end_date: val('end_date'), notes: val('notes'),
      emails: school ? undefined : val('emails'),
    }
    const e = validateSchool(fields)
    setErrs(e)
    if (hasErrors(e)) {
      focusFirst(f, e)
      return false
    }
    const { emails, ...rest } = fields
    return onSave({ ...rest, is_trial: (f.elements.namedItem('is_trial') as HTMLInputElement).checked }, school ? [] : parseEmails(emails ?? ''))
  }

  return (
    <Dialog title={title ?? (school ? 'עריכת פרטים' : 'הוספת בית ספר')} okText={school ? 'שמירה' : 'הוספה'} onClose={onClose} onSubmit={submit}>
      <Field id="name" label="שם בית הספר" value={v.name} err={errs.name} />
      <div className="two">
        <Field id="city" label="עיר" value={v.city} err={errs.city} />
        <Field id="contact_name" label="איש קשר" value={v.contact_name} err={errs.contact_name} />
      </div>
      <Field id="phone" label="טלפון" value={v.phone} err={errs.phone} type="tel" ltr />
      {!school && (
        <label className="s-field" htmlFor="d-emails">
          מיילים מורשים לכניסה
          <textarea id="d-emails" name="emails" dir="ltr" required defaultValue={initial?.emails?.join('\n') ?? ''} {...invalid('d-emails', errs.emails)} />
          <FieldError id="d-emails" msg={errs.emails} />
          <small>מייל אחד בכל שורה.</small>
        </label>
      )}
      <div className="two">
        <Field id="start_date" label="תחילת המנוי" value={v.start_date} err={errs.start_date} type="date" />
        <Field id="end_date" label="סיום המנוי" value={v.end_date} err={errs.end_date} type="date" />
      </div>
      <div className="s-radios"><label htmlFor="d-trial"><input id="d-trial" type="checkbox" name="is_trial" defaultChecked={v.is_trial} /> תקופת ניסיון</label></div>
      <label className="s-field" htmlFor="d-notes">
        הערות
        <textarea id="d-notes" name="notes" defaultValue={v.notes} {...invalid('d-notes', errs.notes)} />
        <FieldError id="d-notes" msg={errs.notes} />
      </label>
    </Dialog>
  )
}

// Add or edit a school, in a modal. On add, the authorized emails are entered too (one per line).
import { Dialog } from '../components/Dialog'
import { EMAIL_RE, fromIso, toIso, today } from '../lib/schools'
import type { School, SchoolInput } from '../lib/types'

type Props = {
  school?: School
  /** Prefill for a new school (e.g. from a lead). */
  initial?: Partial<SchoolInput> & { emails?: string[] }
  title?: string
  onClose: () => void
  onSave: (data: SchoolInput, emails: string[]) => Promise<string | void>
}

function Field({ id, label, value, type = 'text', ltr }: { id: string; label: string; value: string; type?: string; ltr?: boolean }) {
  return (
    <label className="s-field" htmlFor={`d-${id}`}>
      {label}
      <input id={`d-${id}`} name={id} type={type} defaultValue={value} required dir={ltr ? 'ltr' : undefined} />
    </label>
  )
}

export function SchoolForm({ school, initial, title, onClose, onSave }: Props) {
  const nextAug = toIso(new Date(today().getMonth() >= 8 ? today().getFullYear() + 1 : today().getFullYear(), 7, 31))
  const v = school ?? { name: '', city: '', contact_name: '', phone: '', start_date: toIso(today()), end_date: nextAug, is_trial: false, notes: '', ...initial }

  async function submit(f: HTMLFormElement) {
    const req = [...f.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[required]')]
    req.forEach((x) => x.removeAttribute('aria-invalid'))
    const missing = req.filter((x) => !x.value.trim())
    if (missing.length) {
      missing.forEach((x) => x.setAttribute('aria-invalid', 'true'))
      missing[0].focus()
      return 'חסר: ' + missing.map((x) => x.closest('label')?.firstChild?.textContent?.trim()).join(', ') + '.'
    }
    const val = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value.trim()
    const flag = (n: string) => {
      const el = f.elements.namedItem(n) as HTMLInputElement
      el.setAttribute('aria-invalid', 'true')
      el.focus()
    }
    let emails: string[] = []
    if (!school) {
      emails = val('emails').toLowerCase().split(/[\s,]+/).filter(Boolean)
      const bad = emails.find((m) => !EMAIL_RE.test(m))
      if (bad) {
        flag('emails')
        return `המייל "${bad}" לא נראה תקין.`
      }
    }
    if (fromIso(val('end_date')) < fromIso(val('start_date'))) {
      flag('end_date')
      return 'תאריך הסיום לפני תאריך ההתחלה.'
    }
    return onSave(
      {
        name: val('name'), city: val('city'), contact_name: val('contact_name'), phone: val('phone'),
        start_date: val('start_date'), end_date: val('end_date'),
        is_trial: (f.elements.namedItem('is_trial') as HTMLInputElement).checked, notes: val('notes'),
      },
      emails,
    )
  }

  return (
    <Dialog title={title ?? (school ? 'עריכת פרטים' : 'הוספת בית ספר')} okText={school ? 'שמירה' : 'הוספה'} onClose={onClose} onSubmit={submit}>
      <Field id="name" label="שם בית הספר" value={v.name} />
      <div className="two">
        <Field id="city" label="עיר" value={v.city} />
        <Field id="contact_name" label="איש קשר" value={v.contact_name} />
      </div>
      <Field id="phone" label="טלפון" value={v.phone} type="tel" ltr />
      {!school && (
        <label className="s-field" htmlFor="d-emails">
          מיילים מורשים לכניסה
          <textarea id="d-emails" name="emails" dir="ltr" required defaultValue={initial?.emails?.join('\n') ?? ''} />
          <small>מייל אחד בכל שורה.</small>
        </label>
      )}
      <div className="two">
        <Field id="start_date" label="תחילת המנוי" value={v.start_date} type="date" />
        <Field id="end_date" label="סיום המנוי" value={v.end_date} type="date" />
      </div>
      <div className="s-radios"><label htmlFor="d-trial"><input id="d-trial" type="checkbox" name="is_trial" defaultChecked={v.is_trial} /> תקופת ניסיון</label></div>
      <label className="s-field" htmlFor="d-notes">
        הערות
        <textarea id="d-notes" name="notes" defaultValue={v.notes} />
      </label>
    </Dialog>
  )
}

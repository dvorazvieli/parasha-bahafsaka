// Input rules: one function per form, used by the screen before saving.
// The same rules are enforced in the database (supabase/migrations/20261215000004_input_checks.sql),
// so a request that skips the screen is stopped too. A change here changes the migration too.
// Each function returns a message per field; an empty object means the form is valid.

export type Errors<K extends string = string> = Partial<Record<K, string>>

export const LIMITS = { name: 80, school: 120, city: 60, contact: 80, email: 254, notes: 1000, label: 80, desc: 200 } as const

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** Israeli phone: 9 or 10 digits starting with 0. Dashes and spaces are allowed. */
export const PHONE_RE = /^0\d{8,9}$/

export const isEmail = (s: string) => s.length <= LIMITS.email && EMAIL_RE.test(s)
export const isPhone = (s: string) => PHONE_RE.test(s.replace(/[\s-]/g, ''))
/** "a@x.com, b@y.com" or one per line → lower-case list. */
export const parseEmails = (s: string) => s.toLowerCase().split(/[\s,]+/).filter(Boolean)
export const hasErrors = (e: Errors) => Object.keys(e).length > 0

const PHONE_MSG = 'מספר טלפון לא תקין, למשל 052-1234567.'
const EMAIL_MSG = 'כתובת המייל לא נראית תקינה.'

/** Lead form on the home page. */
export function validateLead(v: { fullname: string; school: string; phone: string; email: string }): Errors<keyof typeof v> {
  const e: Errors<keyof typeof v> = {}
  if (!v.fullname.trim()) e.fullname = 'יש לכתוב שם מלא.'
  else if (v.fullname.trim().length > LIMITS.name) e.fullname = `עד ${LIMITS.name} תווים.`
  if (!v.school.trim()) e.school = 'יש לכתוב את שם בית הספר.'
  else if (v.school.trim().length > LIMITS.school) e.school = `עד ${LIMITS.school} תווים.`
  if (!v.phone.trim()) e.phone = 'יש לכתוב מספר טלפון.'
  else if (!isPhone(v.phone)) e.phone = PHONE_MSG
  if (!v.email.trim()) e.email = 'יש לכתוב כתובת מייל.'
  else if (!isEmail(v.email.trim())) e.email = EMAIL_MSG
  return e
}

export type SchoolFields = {
  name: string; city: string; contact_name: string; phone: string
  start_date: string; end_date: string; notes: string
  /** Only when adding a school: the raw text of the emails field. */
  emails?: string
}

/** Add or edit a school. */
export function validateSchool(v: SchoolFields): Errors<keyof SchoolFields> {
  const e: Errors<keyof SchoolFields> = {}
  if (!v.name.trim()) e.name = 'חסר שם בית הספר.'
  else if (v.name.trim().length > LIMITS.school) e.name = `עד ${LIMITS.school} תווים.`
  if (!v.city.trim()) e.city = 'חסרה עיר.'
  else if (v.city.trim().length > LIMITS.city) e.city = `עד ${LIMITS.city} תווים.`
  if (!v.contact_name.trim()) e.contact_name = 'חסר איש קשר.'
  else if (v.contact_name.trim().length > LIMITS.contact) e.contact_name = `עד ${LIMITS.contact} תווים.`
  if (!v.phone.trim()) e.phone = 'חסר טלפון.'
  else if (!isPhone(v.phone)) e.phone = PHONE_MSG
  if (v.emails !== undefined) {
    const list = parseEmails(v.emails)
    const bad = list.find((m) => !isEmail(m))
    if (!list.length) e.emails = 'יש לכתוב לפחות מייל אחד.'
    else if (bad) e.emails = `המייל "${bad}" לא נראה תקין.`
    else if (new Set(list).size < list.length) e.emails = 'אותו מייל כתוב פעמיים.'
  }
  if (!v.start_date) e.start_date = 'חסר תאריך התחלה.'
  if (!v.end_date) e.end_date = 'חסר תאריך סיום.'
  else if (v.start_date && v.end_date < v.start_date) e.end_date = 'תאריך הסיום לפני תאריך ההתחלה.'
  if (v.notes.trim().length > LIMITS.notes) e.notes = `ההערות ארוכות מדי (עד ${LIMITS.notes} תווים).`
  return e
}

/** Extend a subscription. Dates are yyyy-mm-dd, so they compare as text. */
export function validateExtend(newEnd: string, currentEnd: string): Errors<'end'> {
  if (!newEnd) return { end: 'חסר תאריך.' }
  if (newEnd <= currentEnd) return { end: 'התאריך החדש צריך להיות אחרי הסיום הנוכחי.' }
  return {}
}

/** One new email on the school card. */
export function validateNewEmail(email: string, existing: string[]): Errors<'email'> {
  const m = email.trim().toLowerCase()
  if (!m) return { email: 'יש לכתוב מייל.' }
  if (!isEmail(m)) return { email: 'המייל לא תקין.' }
  if (existing.some((x) => x.toLowerCase() === m)) return { email: 'המייל כבר ברשימה.' }
  return {}
}

/** Add a user (owner or school rep). */
export function validateUser(
  v: { email: string; kind: string; school: string; name: string },
  existing: { email: string; active: boolean }[],
): Errors<'email' | 'school' | 'name'> {
  const e: Errors<'email' | 'school' | 'name'> = {}
  const m = v.email.trim().toLowerCase()
  const same = existing.find((r) => r.email.toLowerCase() === m)
  if (!m) e.email = 'יש לכתוב מייל.'
  else if (!isEmail(m)) e.email = 'צריך מייל תקין.'
  else if (same) e.email = same.active ? 'המייל הזה כבר ברשימה.' : 'המייל הזה כבר ברשימה, והגישה שלו כבויה. אפשר להחזיר אותה בשורה שלו.'
  if (v.kind !== 'owner' && !v.school) e.school = 'יש לבחור בית ספר.'
  if (v.name.trim().length > LIMITS.label) e.name = 'השם ארוך מדי.'
  return e
}

/** The same types and size as files-config.ts on the server (R2). */
export const MEDIA_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp']
export const MAX_FILE_BYTES = 1_000_000_000
export const isMedia = (f: { type: string }) => MEDIA_TYPES.includes(f.type)
export const tooBig = (f: { size?: number }) => (f.size ?? 0) > MAX_FILE_BYTES

/** Upload or replace the content of one parasha. */
export function validateUpload(v: { file?: { type: string; size?: number } | null; desc: string }): Errors<'file' | 'desc'> {
  const e: Errors<'file' | 'desc'> = {}
  if (!v.file) e.file = 'יש לבחור קובץ.'
  else if (!isMedia(v.file)) e.file = 'אפשר להעלות סרטון (MP4, WEBM, MOV) או תמונה (JPG, PNG, WEBP).'
  else if (tooBig(v.file)) e.file = 'הקובץ גדול מ־1GB. כדאי לייצא את הסרטון באיכות נמוכה יותר.'
  if (v.desc.trim().length > LIMITS.desc) e.desc = `התיאור ארוך מדי (עד ${LIMITS.desc} תווים).`
  return e
}

/** Replace a whole book (or everything). `unmatched` are file names with no parasha, or not a video/image. */
export function validateBulk(count: number, unmatched: string[], wholeYear: boolean): Errors<'files'> {
  if (!count) return { files: 'יש לבחור לפחות קובץ אחד.' }
  if (unmatched.length) return { files: `לא מצאתי פרשה${wholeYear ? '' : ' בחומש הזה'} לקבצים: ${unmatched.join(', ')}. שם הקובץ צריך להיות שם הפרשה, למשל "וישב.mp4".` }
  return {}
}

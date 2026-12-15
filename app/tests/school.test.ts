// Tests for the main action: adding a school, so it can project the weekly content,
// and its subscription status (which decides whether the rep sees the content).
// Run without the database and without signing in:  npm test  (in app/)
// They also run on GitHub for every Pull Request (.github/workflows/tests.yml).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseEmails, validateSchool, type SchoolFields } from '../src/lib/validation.ts'
import { status, toIso, today } from '../src/lib/schools.ts'

const good: SchoolFields = {
  name: 'בית יעקב נווה אורה', city: 'בני ברק', contact_name: 'רחל כהן', phone: '03-5700000',
  start_date: '2026-09-01', end_date: '2027-08-31', notes: '', emails: 'office@neve.example\nrachel@neve.example',
}

test('הוספת בית ספר: קלט תקין עובר, בלי שום הודעה', () => {
  assert.deepEqual(validateSchool(good), {})
  assert.deepEqual(parseEmails(good.emails!), ['office@neve.example', 'rachel@neve.example'])
})

test('הוספת בית ספר: טלפון וסדר תאריכים נעצרים עם ההודעה הנכונה', () => {
  const e = validateSchool({ ...good, phone: '123', end_date: '2026-08-01' })
  assert.equal(e.phone, 'מספר טלפון לא תקין, למשל 052-1234567.')
  assert.equal(e.end_date, 'תאריך הסיום לפני תאריך ההתחלה.')
  assert.deepEqual(Object.keys(e).sort(), ['end_date', 'phone'])
})

test('הוספת בית ספר: שדות חובה ריקים נעצרים', () => {
  const e = validateSchool({ ...good, name: '  ', city: '', emails: '' })
  assert.equal(e.name, 'חסר שם בית הספר.')
  assert.equal(e.city, 'חסרה עיר.')
  assert.equal(e.emails, 'יש לכתוב לפחות מייל אחד.')
})

test('הוספת בית ספר: מייל לא תקין נעצר, ומוזכר בהודעה', () => {
  assert.equal(validateSchool({ ...good, emails: 'office@neve.example\nnot-mail' }).emails, 'המייל "not-mail" לא נראה תקין.')
})

test('מצב המנוי: בתוקף, בניסיון, או הסתיים', () => {
  const d = (days: number) => { const x = today(); x.setDate(x.getDate() + days); return toIso(x) }
  assert.equal(status({ end_date: d(30), is_trial: false }), 'ok')
  assert.equal(status({ end_date: d(0), is_trial: false }), 'ok') // the last day still counts
  assert.equal(status({ end_date: d(10), is_trial: true }), 'trial')
  assert.equal(status({ end_date: d(-1), is_trial: false }), 'end')
  assert.equal(status({ end_date: d(-1), is_trial: true }), 'end')
})

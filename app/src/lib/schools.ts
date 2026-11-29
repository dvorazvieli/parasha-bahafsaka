// Subscription status is never stored: it is computed from the dates (tables-plan.md).
import type { School } from './types'

export type Status = 'ok' | 'trial' | 'end'
export const STATUS_LABEL: Record<Status, string> = { ok: 'פעיל', trial: 'בניסיון', end: 'הסתיים' }

const DAY = 86_400_000

/** Today at midnight, local time. */
export function today(): Date {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function fromIso(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 31.8.2027 */
export function fmt(s: string): string {
  const d = fromIso(s)
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`
}

export function status(s: Pick<School, 'end_date' | 'is_trial'>): Status {
  if (fromIso(s.end_date) < today()) return 'end'
  return s.is_trial ? 'trial' : 'ok'
}

/** Ends within the coming month (and has not ended yet). */
export function endsSoon(s: Pick<School, 'end_date' | 'is_trial'>): boolean {
  return status(s) !== 'end' && (fromIso(s.end_date).getTime() - today().getTime()) / DAY <= 31
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

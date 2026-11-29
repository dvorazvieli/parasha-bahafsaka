// Which parasha is read this Shabbat, by the Hebrew calendar, Israel custom (with @hebcal/core).
// Nothing about the week is stored: it is computed every time (tables-plan.md).
import { HDate, Sedra } from '@hebcal/core'

export type Week = {
  shabbat: Date
  /** parashot.id values (1..54). Two ids when parashot are joined. Empty on a festival Shabbat. */
  ids: number[]
}

/** The Shabbat on or after `date`, and its parasha. */
export function weekOf(date: Date): Week {
  const h = new HDate(date).onOrAfter(6)
  const r = new Sedra(h.getFullYear(), true).lookup(h)
  const ids = r.chag ? [] : (Array.isArray(r.num) ? r.num : [r.num]).filter((n): n is number => typeof n === 'number')
  return { shabbat: h.greg(), ids }
}

/** This week and the next one. */
export function thisAndNext(today: Date): [Week, Week] {
  const a = weekOf(today)
  const n = new Date(a.shabbat)
  n.setDate(n.getDate() + 1)
  return [a, weekOf(n)]
}

/** 5.12 */
export const dayMonth = (d: Date) => `${d.getDate()}.${d.getMonth() + 1}`

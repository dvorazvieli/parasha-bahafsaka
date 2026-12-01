// The schedule of weekly_parashot: for every Shabbat, which parasha (Israel custom), from @hebcal/core,
// the same calendar as app/src/lib/parasha.ts. A festival Shabbat gets no row; joined parashot get two rows.
//   node weekly-parashot.mjs --sql 2026-11-01 2031-12-31   prints SQL rows (used for the first migration)
//   node weekly-parashot.mjs                                adds the coming two years to the database
//                                                           (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY; runs every night
//                                                           in .github/workflows/backup.yml, so the table never runs out)
import { HDate, Sedra } from '@hebcal/core'

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function schedule(from, to) {
  const rows = []
  let h = new HDate(from).onOrAfter(6)
  while (h.greg() <= to) {
    const r = new Sedra(h.getFullYear(), true).lookup(h)
    if (!r.chag) for (const n of Array.isArray(r.num) ? r.num : [r.num]) if (typeof n === 'number') rows.push({ shabbat: iso(h.greg()), parasha_id: n })
    h = h.add(7)
  }
  return rows
}

if (process.argv[2] === '--sql') {
  const rows = schedule(new Date(process.argv[3]), new Date(process.argv[4]))
  console.log(`insert into public.weekly_parashot (shabbat, parasha_id) values\n${rows.map((r) => `('${r.shabbat}',${r.parasha_id})`).join(',\n')}\non conflict do nothing;`)
} else {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env
  if (!url || !key) throw new Error('missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY')
  const from = new Date()
  const to = new Date(from.getFullYear() + 2, from.getMonth(), from.getDate())
  const rows = schedule(from, to)
  const res = await fetch(`${url}/rest/v1/weekly_parashot?on_conflict=shabbat,parasha_id`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify(rows),
  })
  if (!res.ok) throw new Error(`weekly_parashot: ${res.status} ${await res.text()}`)
  console.log(`weekly_parashot: ${rows.length} rows checked, until ${iso(to)}`)
}

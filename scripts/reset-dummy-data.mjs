// Put the dummy data back to its starting state: empties the "contents" storage bucket, then runs supabase/seed.sql.
// Run from the project folder:  node scripts/reset-dummy-data.mjs
// Needs SUPABASE_ACCESS_TOKEN in .env, and app/.env.local. Course version only (dummy data).
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createClient } from './../app/node_modules/@supabase/supabase-js/dist/index.mjs'

const env = (file) => Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const app = env('app/.env.local')
const root = env('.env')
const sb = createClient(app.VITE_SUPABASE_URL, app.VITE_SUPABASE_PUBLISHABLE_KEY)

// 1. empty the bucket (files are in folders by parasha id)
let removed = 0
const { data: folders } = await sb.storage.from('contents').list('', { limit: 1000 })
for (const f of folders ?? []) {
  const { data: files } = await sb.storage.from('contents').list(f.name, { limit: 1000 })
  const paths = (files ?? []).map((x) => `${f.name}/${x.name}`)
  if (paths.length) {
    const { error } = await sb.storage.from('contents').remove(paths)
    if (error) throw error
    removed += paths.length
  }
}
console.log('files removed:', removed)

// 2. run seed.sql through the Management API (curl, because of the network filter on this computer)
const ref = new URL(app.VITE_SUPABASE_URL).hostname.split('.')[0]
const body = JSON.stringify({ query: fs.readFileSync('supabase/seed.sql', 'utf8') + '\nselect (select count(*) from contents where is_active) active;' })
const tmp = `${process.env.TEMP || '/tmp'}/seed-q.json`
fs.writeFileSync(tmp, body)
const out = execFileSync('curl', ['-s', '--ssl-no-revoke', '-X', 'POST', '-H', `Authorization: Bearer ${root.SUPABASE_ACCESS_TOKEN}`, '-H', 'Content-Type: application/json',
  `https://api.supabase.com/v1/projects/${ref}/database/query`, '--data-binary', `@${tmp}`]).toString()
fs.unlinkSync(tmp)
console.log('seed:', out)

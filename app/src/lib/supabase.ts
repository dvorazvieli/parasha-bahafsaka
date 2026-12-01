// The one connection to Supabase. Only the public (publishable) key: it reaches the browser.
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

if (!url || !key) {
  throw new Error('חסרים VITE_SUPABASE_URL ו־VITE_SUPABASE_PUBLISHABLE_KEY בקובץ app/.env.local')
}

// The session stays in the browser and renews itself; after Google, the code in the address is exchanged once (PKCE).
export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
})

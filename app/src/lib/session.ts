// Who is signed in: read once on load, then follow every change (sign-in, renewal, sign-out).
import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { logError, setErrorLogUser } from './error-logging/log-error'
import { logEvent } from './log-event'
import { supabase } from './supabase'

/** undefined while the first check runs, null when nobody is signed in. */
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

export function displayName(s: Session) {
  return (s.user.user_metadata?.full_name as string | undefined) || s.user.email || ''
}

export async function signOut() {
  await logEvent('user_logout', { what: 'יציאה מהמערכת' }) // await: written before the session is gone
  setErrorLogUser(null)
  const { error } = await supabase.auth.signOut()
  if (error) await supabase.auth.signOut({ scope: 'local' }) // e.g. offline: still sign out in this browser
}

export type Who =
  | { role: 'owner'; full_name: string | null }
  | { role: 'rep'; school_id: number; school_name: string; school_valid: boolean; school_end: string }

/** The role of whoever signed in, from the database (whoami). null: not on the list. Bound to the email, not the session object. */
export function useWho(email: string | undefined) {
  const [state, setState] = useState<{ who?: Who | null; error?: boolean }>({})
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!email) return
    let live = true
    setState({})
    supabase.rpc('whoami').then(({ data, error }) => {
      if (!live) return
      if (error) { void logError({ source: 'whoami', error }); setState({ error: true }) }
      else setState({ who: (data?.[0] as Who | undefined) ?? null })
    })
    return () => { live = false }
  }, [email, n])
  return { ...state, retry: () => setN((x) => x + 1) }
}

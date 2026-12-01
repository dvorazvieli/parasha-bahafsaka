// Who is signed in: read once on load, then follow every change (sign-in, renewal, sign-out).
import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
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
  const { error } = await supabase.auth.signOut()
  if (error) await supabase.auth.signOut({ scope: 'local' }) // e.g. offline: still sign out in this browser
}

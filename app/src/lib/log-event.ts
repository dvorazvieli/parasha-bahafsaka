// The action log (system_logs), through log_event in the database. What is logged: system-plan.md, "יומן פעולות".
// Never throws, and never changes the result of what she did.
import { logError } from './error-logging/log-error'
import { supabase } from './supabase'

export type EventType =
  | 'user_login' | 'user_logout' | 'permission_denied'
  | 'record_created' | 'record_updated' | 'record_deleted'
  | 'admin_action' | 'content_projected'

export type EventMeta = { table?: string; record_id?: number | string | null; what: string; fields?: string[] } & Record<string, unknown>

/**
 * After a successful save: void logEvent(...), without waiting. On sign-out: await, so it is written first.
 * The email of whoever is signed in is added here, from the session.
 */
export async function logEvent(eventType: EventType, metadata: EventMeta): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession()
    const email = data.session?.user.email ?? null
    const { error } = await supabase.rpc('log_event', { p_event_type: eventType, p_metadata: { email, ...metadata } })
    if (error) void logError({ source: 'log_event', level: 'warning', error, context: { eventType } })
  } catch (e) {
    void logError({ source: 'log_event', level: 'warning', error: e, context: { eventType } })
  }
}

/** Set when she picks an account in Google's window; read once her role is known, so a sign-in is logged once. */
export const LOGIN_PENDING = 'login_pending'

// Google sign-in in Google's own small window (Google Identity Services), then the signed token goes to Supabase
// in the background (signInWithIdToken). The browser never leaves the site for a supabase.co page:
// filters like Netiv block that page, and most schools are behind such filters. Approved by the course teacher, 1.12.2026.
import { LOGIN_PENDING } from './log-event'
import { supabase } from './supabase'

// The OAuth client "פרשה בהפסקה — כניסה עם Google". A client ID is public (it is in every Google button); the secret is only in Supabase.
export const GOOGLE_CLIENT_ID = '861280311681-6g8pfmd3l2vpgc4gisqsk1u4jh8u2m9v.apps.googleusercontent.com'

type CredentialResponse = { credential: string }
type ButtonOptions = { theme: string; size: string; text: string; shape: string; locale: string; width: number; logo_alignment: string }
type GoogleId = {
  initialize: (o: { client_id: string; callback: (r: CredentialResponse) => void; nonce: string; ux_mode: 'popup'; use_fedcm_for_button?: boolean }) => void
  renderButton: (el: HTMLElement, o: ButtonOptions) => void
}
declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

let loading: Promise<GoogleId> | null = null

/** Loads Google's script once. */
function loadGoogle(): Promise<GoogleId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client?hl=he'
    s.async = true
    s.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('google')))
    s.onerror = () => { loading = null; reject(new Error('google')) }
    document.head.appendChild(s)
  })
  return loading
}

/** A one-time random value: Google puts its hash in the token, and Supabase checks it against the raw value. */
async function makeNonce() {
  const raw = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  const hashed = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return { raw, hashed }
}

/** Draws Google's button into `el`. When she picks an account, the session is created in Supabase. */
export async function renderGoogleButton(el: HTMLElement, onBusy: (b: boolean) => void, onError: (msg: string) => void) {
  const [g, nonce] = await Promise.all([loadGoogle(), makeNonce()])
  g.initialize({
    client_id: GOOGLE_CLIENT_ID,
    nonce: nonce.hashed,
    ux_mode: 'popup',
    use_fedcm_for_button: false, // a regular popup window: works in every browser, and can be checked with Playwright
    callback: async ({ credential }) => {
      onBusy(true)
      sessionStorage.setItem(LOGIN_PENDING, '1') // the sign-in is logged once, when her role is known
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: credential, nonce: nonce.raw })
      onBusy(false)
      if (error) sessionStorage.removeItem(LOGIN_PENDING)
      if (error) onError('הכניסה לא הצליחה. כדאי לנסות שוב בעוד רגע.')
      // success: onAuthStateChange (useSession) moves her into the system
    },
  })
  el.replaceChildren()
  g.renderButton(el, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'iw', width: Math.min(el.clientWidth || 360, 400), logo_alignment: 'center' })
}

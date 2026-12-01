// The login screen, as in screens-spec.html: one Google button. Every inner screen shows it when nobody is signed in.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'
import { supabase } from '../lib/supabase'

const FIRST_SCREEN = '/contents' // fixed in code, never taken from the address

export function LoginPage() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const h1 = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    document.title = 'כניסה למערכת · פרשה בהפסקה'
    h1.current?.focus()
  }, [])

  const login = async () => {
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${FIRST_SCREEN}` },
    })
    if (error) {
      setError('הכניסה לא הצליחה. כדאי לנסות שוב בעוד רגע.')
      setBusy(false)
    }
  }

  return (
    <>
      <SkipLink />
      <AccessibilityMenu place="float" />
      <main id="main" className="s-login" tabIndex={-1}>
        <div className="glass-card">
          <img src="/brand/logo-transparent.png" alt="פרשה בהפסקה" />
          <h1 className="s-h1" tabIndex={-1} ref={h1}>כניסה למערכת</h1>
          <p>הכניסה עם חשבון גוגל. נכנסים רק מיילים שרשומים אצלנו: של בעלת העסק, ושל נציגות בבתי ספר עם מנוי.</p>
          <button className="s-google" type="button" onClick={login} disabled={busy} aria-busy={busy}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
            {busy ? 'עוברת לגוגל…' : 'כניסה עם גוגל'}
          </button>
          {error && <p className="s-error" role="alert" style={{ padding: 0 }}>{error}</p>}
          <Link className="s-btn link" to="/">חזרה לדף הבית</Link>
        </div>
      </main>
    </>
  )
}

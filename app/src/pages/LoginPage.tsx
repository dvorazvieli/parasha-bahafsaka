// The login screen, as in screens-spec.html. The button is Google's own (it opens Google's small window),
// so the browser never leaves the site: see lib/googleSignIn.ts. Every inner screen shows this screen when nobody is signed in;
// after signing in she stays on the screen she asked for.
import { logError } from '../lib/error-logging/log-error'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'
import { renderGoogleButton } from '../lib/googleSignIn'

export function LoginPage() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const h1 = useRef<HTMLHeadingElement>(null)
  const btn = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'כניסה למערכת · פרשה בהפסקה'
    h1.current?.focus()
    renderGoogleButton(btn.current!, setBusy, setError)
      .then(() => setReady(true))
      .catch((e) => { void logError({ source: 'google_button', level: 'warning', error: e }); setError('הכפתור של גוגל לא נטען. ייתכן שסינון חוסם את accounts.google.com. כדאי לרענן, או לבקש מהסינון לאשר אותו.') })
  }, [])

  return (
    <>
      <SkipLink />
      <AccessibilityMenu place="float" />
      <main id="main" className="s-login" tabIndex={-1}>
        <div className="glass-card">
          <img src="/brand/logo-transparent.png" alt="פרשה בהפסקה" />
          <h1 className="s-h1" tabIndex={-1} ref={h1}>כניסה למערכת</h1>
          <p>הכניסה עם חשבון גוגל. נכנסים רק מיילים שרשומים אצלנו: של בעלת העסק, ושל נציגות בבתי ספר עם מנוי.</p>
          <div className="s-gbtn" ref={btn} aria-busy={busy || !ready} />
          {!ready && !error && <p className="s-loading" role="status" style={{ padding: 0 }}>טוענת את הכפתור של גוגל…</p>}
          {busy && <p role="status">נכנסת…</p>}
          {error && <p className="s-error" role="alert" style={{ padding: 0 }}>{error}</p>}
          <Link className="s-btn link" to="/">חזרה לדף הבית</Link>
        </div>
      </main>
    </>
  )
}

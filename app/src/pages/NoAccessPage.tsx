// Signed in with Google, but the email is not on the list (not the owner, not registered on a school).
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'
import { signOut } from '../lib/session'

export function NoAccessPage({ email }: { email: string }) {
  const h1 = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    document.title = 'אין גישה · פרשה בהפסקה'
    h1.current?.focus()
  }, [])
  return (
    <>
      <SkipLink />
      <AccessibilityMenu place="float" />
      <main id="main" className="s-login" tabIndex={-1}>
        <div className="glass-card">
          <img src="/brand/logo-transparent.png" alt="פרשה בהפסקה" />
          <h1 className="s-h1" tabIndex={-1} ref={h1}>אין לך גישה למערכת הזו</h1>
          <p>המייל <bdi dir="ltr">{email}</bdi> לא רשום אצלנו. נציגה של בית ספר נכנסת עם המייל שבית הספר רשם.</p>
          <button className="s-btn" type="button" onClick={signOut}>יציאה, וכניסה עם מייל אחר</button>
          <Link className="s-btn link" to="/">חזרה לדף הבית</Link>
        </div>
      </main>
    </>
  )
}

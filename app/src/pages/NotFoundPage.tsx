// An address that doesn't exist (a typo, an old link): a clear way back, without asking to sign in.
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'

export function NotFoundPage() {
  const h1 = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    document.title = 'הדף לא נמצא · פרשה בהפסקה'
    h1.current?.focus()
  }, [])
  return (
    <>
      <SkipLink />
      <AccessibilityMenu place="float" />
      <main id="main" className="s-login" tabIndex={-1}>
        <div className="glass-card">
          <img src="/brand/logo-transparent.png" alt="פרשה בהפסקה" />
          <h1 className="s-h1" tabIndex={-1} ref={h1}>הדף לא נמצא</h1>
          <p>ייתכן שהכתובת לא נכונה, או שהדף הוסר.</p>
          <Link className="s-btn primary" to="/">לדף הבית</Link>
          <Link className="s-btn link" to="/contents">כניסה למערכת</Link>
        </div>
      </main>
    </>
  )
}

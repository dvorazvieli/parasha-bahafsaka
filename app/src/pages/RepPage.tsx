// A school representative: a top bar only (like screens-spec.html). The weekly screen and projection come later.
import { useEffect, useRef } from 'react'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'
import { Icon } from '../components/Icon'
import { signOut } from '../lib/session'

export function RepPage({ email, school, valid }: { email: string; school: string; valid: boolean }) {
  const h1 = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    document.title = 'התוכן של השבוע · פרשה בהפסקה'
    h1.current?.focus()
  }, [])
  return (
    <div className="s-app rep">
      <SkipLink />
      <header className="s-top">
        <span className="s-logo"><img src="/brand/logo-transparent.png" alt="פרשה בהפסקה" /></span>
        <div className="s-school"><small>מקרינות עבור</small><b><bdi>{school}</bdi></b></div>
        <div className="s-user"><bdi dir="ltr">{email}</bdi><AccessibilityMenu place="bar" /><button className="s-btn small" type="button" onClick={signOut}><Icon name="out" />יציאה</button></div>
      </header>
      <main id="main" className="s-main" tabIndex={-1}>
        <div className="s-stop glass-card">
          <h1 className="s-h1" tabIndex={-1} ref={h1}>{valid ? 'התוכן של השבוע' : 'המנוי הסתיים'}</h1>
          <p>{valid ? 'המסך הזה בבנייה. בקרוב: הסרטון של השבוע, ומסך הקרנה.' : 'לחידוש המנוי, כדאי לפנות לפרשה בהפסקה.'}</p>
        </div>
      </main>
    </div>
  )
}

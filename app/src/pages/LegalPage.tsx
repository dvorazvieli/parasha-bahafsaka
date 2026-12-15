// Shared frame for the open legal pages (/privacy, /terms): no login, outside the owner's frame, not in any menu.
// Same look as the accessibility statement.
import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'

export const CONTACT_EMAIL = 'shalom@parasha-bahafsaka.co.il' // made up, like the home page, until the client gives a real one
export const LEGAL_UPDATED = '15.12.2026'

export function Mail() {
  return <a href={`mailto:${CONTACT_EMAIL}`}><bdi>{CONTACT_EMAIL}</bdi></a>
}

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => { document.title = `${title} · פרשה בהפסקה` }, [title])
  return (
    <div className="a11y-page">
      <SkipLink />
      <AccessibilityMenu place="float" />
      <main id="main" tabIndex={-1} className="s-inner a11y-doc glass-card legal-doc">
        <Link className="s-back" to="/">→ לדף הבית</Link>
        <h1 className="s-h1">{title}</h1>
        <p className="small">עודכן לאחרונה: <bdi>{LEGAL_UPDATED}</bdi></p>
        {children}
        <nav className="about-links" aria-label="דפים נוספים">
          <Link to="/">דף הבית</Link>
          <Link to="/about">אודות</Link>
          <Link to="/privacy">מדיניות פרטיות</Link>
          <Link to="/terms">תנאי שימוש</Link>
          <Link to="/accessibility">הצהרת נגישות</Link>
        </nav>
      </main>
    </div>
  )
}

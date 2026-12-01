// דף אודות, at /about. Opens without login, outside the owner's frame, and is not linked from any menu.
// Google asks for it as the app's home page (Google login, Drive backup). Wording approved 29.11.2026.
// The email is the same made-up one as on the home page, until the client gives a real one.
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'

const SITE = 'https://parasha-bahafsaka.vercel.app'
const NAME = 'פרשה בהפסקה'
const EMAIL = 'shalom@parasha-bahafsaka.co.il'
const DESCRIPTION =
  'סרטון או תוכן אחר על פרשת השבוע, שבתי ספר בית יעקב מקרינים על המסכים בהפסקה. המערכת יודעת לבד מה הפרשה, ומקרינה רק לבתי ספר עם מנוי בתוקף.'

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: NAME,
  url: SITE,
  logo: `${SITE}/logo-512.png`,
  description: DESCRIPTION,
  contactPoint: { '@type': 'ContactPoint', email: EMAIL, contactType: 'customer service' },
}

export function AboutPage() {
  useEffect(() => { document.title = NAME }, [])
  return (
    <div className="a11y-page">
      <SkipLink />
      <AccessibilityMenu place="float" />
      <main id="main" tabIndex={-1} className="about-doc">
        <Link className="s-back" to="/">→ לדף הבית</Link>
        <img className="about-logo" src="/logo-512.png" width={512} height={395} alt="הלוגו של פרשה בהפסקה: פעמון זהב, ענן תכלת וספר פתוח" />
        <h1 className="s-h1">{NAME}</h1>
        <p className="about-lead">{DESCRIPTION}</p>

        <h2>של מי המערכת</h2>
        <p>של "{NAME}".</p>

        <h2>יצירת קשר</h2>
        <p><a href={`mailto:${EMAIL}`}><bdi>{EMAIL}</bdi></a></p>

        <nav className="about-links" aria-label="דפים נוספים">
          <Link to="/">דף הבית</Link>
          <Link to="/privacy">מדיניות פרטיות</Link>
          <Link to="/terms">תנאי שימוש</Link>
          <Link to="/accessibility">הצהרת נגישות</Link>
        </nav>
        <p className="about-copy">© <bdi>2026</bdi> {NAME}</p>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    </div>
  )
}

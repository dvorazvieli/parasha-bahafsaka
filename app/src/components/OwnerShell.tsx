// The owner's frame: the menu on the right (a top bar on narrow screens), like screens-spec.html.
// Every screen from the plan is in the menu; a screen not built yet is marked "בקרוב".
import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { displayName, signOut, useSession } from '../lib/session'
import { supabase } from '../lib/supabase'
import { LoginPage } from '../pages/LoginPage'
import { Icon, type IconName } from './Icon'
import { ThemeSwitch, useSystemTheme } from './ThemeSwitch'
import { AccessibilityMenu, SkipLink } from './AccessibilityMenu'

const MENU: { to: string; label: string; icon: IconName; soon?: boolean }[] = [
  { to: '/contents', label: 'תכנים', icon: 'film' },
  { to: '/schools', label: 'בתי ספר', icon: 'school' },
  { to: '/leads', label: 'פניות', icon: 'inbox' },
]

/** How many leads are still "new" (refreshes when the leads screen changes something). */
function useNewLeads() {
  const [n, setN] = useState(0)
  useEffect(() => {
    const load = async () => {
      const { count } = await supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new')
      setN(count ?? 0)
    }
    load()
    window.addEventListener('leads-changed', load)
    return () => window.removeEventListener('leads-changed', load)
  }, [])
  return n
}

/** Inner screens: a loading line during the first check, the login screen without a session, the frame with one. */
export function OwnerShell() {
  const session = useSession()
  if (session === undefined) return <p className="s-loading" role="status">טוענת…</p>
  if (!session) return <LoginPage />
  return <Frame name={displayName(session)} />
}

function Frame({ name }: { name: string }) {
  const fresh = useNewLeads()
  const [theme, setTheme] = useSystemTheme()
  // a logo for each background: the dark-background logo, and the original one for light backgrounds
  const logo = theme === 'light' ? '/logo-light.png' : '/logo.png'
  return (
    <div className="s-app">
      <SkipLink />
      <aside className="s-side" aria-label="תפריט המערכת">
        <NavLink className="s-logo" to="/contents"><img src={logo} alt="פרשה בהפסקה: לתכנים" /></NavLink>
        <nav className="s-nav" aria-label="ראשי">
          {MENU.map((m) => (
            <NavLink key={m.to} to={m.to}>
              <Icon name={m.icon} />
              <span>{m.label}</span>
              {m.soon && <span className="soon-tag">בקרוב</span>}
              {m.to === '/leads' && fresh > 0 && <span className="count" aria-label={fresh === 1 ? 'פנייה חדשה אחת' : `${fresh} פניות חדשות`}>{fresh}</span>}
            </NavLink>
          ))}
          <hr />
          <NavLink to="/weekly">
            <Icon name="eye" />
            <span>תצוגה מקדימה</span>
            <span className="soon-tag">בקרוב</span>
          </NavLink>
        </nav>
        <div className="s-who"><div className="s-tools"><ThemeSwitch theme={theme} setTheme={setTheme} /><AccessibilityMenu place="side" /></div><span>מחוברת בתור <b><bdi>{name}</bdi></b></span><button className="s-btn small" type="button" onClick={signOut}><Icon name="out" />יציאה</button><NavLink to="/accessibility">הצהרת נגישות</NavLink></div>
      </aside>
      <main id="main" className="s-main" tabIndex={-1}>
        <div className="s-inner"><Outlet /></div>
      </main>
    </div>
  )
}

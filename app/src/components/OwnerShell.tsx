// The owner's frame: the menu on the right (a top bar on narrow screens), like screens-spec.html.
// Every screen from the plan is in the menu; a screen not built yet is marked "בקרוב".
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary } from '../lib/error-logging/error-boundary'
import { setErrorLogUser } from '../lib/error-logging/log-error'
import { LOGIN_PENDING, logEvent } from '../lib/log-event'
import { displayName, signOut, useSession, useWho } from '../lib/session'
import { NoAccessPage } from '../pages/NoAccessPage'
import { RepPage } from '../pages/RepPage'
import { supabase } from '../lib/supabase'
import { LoginPage } from '../pages/LoginPage'
import { Icon, type IconName } from './Icon'
import { ThemeSwitch, useSystemTheme } from './ThemeSwitch'
import { AccessibilityMenu, SkipLink } from './AccessibilityMenu'

const MENU: { to: string; label: string; icon: IconName; soon?: boolean }[] = [
  { to: '/contents', label: 'תכנים', icon: 'film' },
  { to: '/schools', label: 'בתי ספר', icon: 'school' },
  { to: '/leads', label: 'פניות', icon: 'inbox' },
  { to: '/users', label: 'משתמשות', icon: 'users' },
  { to: '/admin/logs', label: 'יומן פעולות', icon: 'log' },
  // ⚠️ "/admin/errors" נמצא כאן במכוון **לא**: יומן השגיאות הוא מסך תחזוקה של
  // בעלת המערכת, לא של המשתמשות. המסלול עצמו חי ונגיש בהקלדה ידנית (רק לבעלת העסק,
  // ובמסד has_role('owner')). את היומן Claude קורא ישר מהמסד.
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
  return <ByRole email={session.user.email ?? ''} name={displayName(session)} userId={session.user.id} />
}

/** After signing in: the role decides. Not on the list: "אין לך גישה". A representative: her own screen. */
function ByRole({ email, name, userId }: { email: string; name: string; userId: string }) {
  const { who, error, retry } = useWho(email)
  const { pathname } = useLocation()
  // once the role is known: who the error log names, and the sign-in row (once per sign-in, by the mark from Google's window)
  useEffect(() => {
    if (who === undefined) return
    setErrorLogUser(who ? { id: userId, name: who.role === 'owner' ? who.full_name || 'בעלת העסק' : `נציגה, ${who.school_name}` } : null)
    if (sessionStorage.getItem(LOGIN_PENDING)) {
      sessionStorage.removeItem(LOGIN_PENDING)
      void logEvent(who ? 'user_login' : 'permission_denied', { what: who ? 'כניסה למערכת' : 'ניסיון כניסה בלי הרשאה' })
    }
  }, [who, userId])
  if (error) return <div className="s-error" role="alert"><p>לא הצלחנו לבדוק את הגישה.</p><button className="s-btn" type="button" onClick={retry}>לנסות שוב</button></div>
  if (who === undefined) return <p className="s-loading" role="status">טוענת…</p>
  if (who === null) return <NoAccessPage email={email} />
  if (who.role === 'rep') return <ErrorBoundary key={pathname} source="rep_page"><RepPage email={email} school={who.school_name} valid={who.school_valid} end={who.school_end} /></ErrorBoundary>
  return <Frame name={who.full_name || name} />
}

function Frame({ name }: { name: string }) {
  const { pathname } = useLocation()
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
            <Icon name="preview" />
            <span>תצוגה מקדימה</span>
            
          </NavLink>
        </nav>
        <div className="s-who"><div className="s-tools"><ThemeSwitch theme={theme} setTheme={setTheme} /><AccessibilityMenu place="side" /></div><span>מחוברת בתור <b><bdi>{name}</bdi></b></span><button className="s-btn small" type="button" onClick={signOut}><Icon name="out" />יציאה</button><span className="s-links"><Link to="/">לדף הבית של האתר</Link> · <NavLink to="/accessibility">הצהרת נגישות</NavLink></span></div>
      </aside>
      <main id="main" className="s-main" tabIndex={-1}>
        <div className="s-inner"><ErrorBoundary key={pathname} source="app_shell"><Outlet /></ErrorBoundary></div>
      </main>
    </div>
  )
}

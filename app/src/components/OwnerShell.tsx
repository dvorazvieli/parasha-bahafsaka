// The owner's frame: the menu on the right (a top bar on narrow screens), like screens-spec.html.
// Every screen from the plan is in the menu; a screen not built yet is marked "בקרוב".
import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Icon, type IconName } from './Icon'
import { ThemeSwitch } from './ThemeSwitch'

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

export function OwnerShell() {
  const fresh = useNewLeads()
  return (
    <div className="s-app">
      <aside className="s-side" aria-label="תפריט המערכת">
        <NavLink className="s-logo" to="/contents"><img src="/logo.png" alt="פרשה בהפסקה: לתכנים" /></NavLink>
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
        <div className="s-who"><ThemeSwitch /><span>גרסת קורס: נתונים בדויים, עוד בלי כניסה</span></div>
      </aside>
      <main className="s-main">
        <div className="s-inner"><Outlet /></div>
      </main>
    </div>
  )
}

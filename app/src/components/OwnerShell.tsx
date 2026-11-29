// The owner's frame: the menu on the right (a top bar on narrow screens), like screens-spec.html.
// Every screen from the plan is in the menu; a screen not built yet is marked "בקרוב".
import { NavLink, Outlet } from 'react-router-dom'
import { Icon, type IconName } from './Icon'

const MENU: { to: string; label: string; icon: IconName; soon?: boolean }[] = [
  { to: '/contents', label: 'תכנים', icon: 'film', soon: true },
  { to: '/schools', label: 'בתי ספר', icon: 'school' },
  { to: '/leads', label: 'פניות', icon: 'inbox', soon: true },
]

export function OwnerShell() {
  return (
    <div className="s-app">
      <aside className="s-side" aria-label="תפריט המערכת">
        <NavLink className="s-logo" to="/schools"><img src="/logo.png" alt="פרשה בהפסקה: לבתי הספר" /></NavLink>
        <nav className="s-nav" aria-label="ראשי">
          {MENU.map((m) => (
            <NavLink key={m.to} to={m.to}>
              <Icon name={m.icon} />
              <span>{m.label}</span>
              {m.soon && <span className="soon-tag">בקרוב</span>}
            </NavLink>
          ))}
          <hr />
          <NavLink to="/weekly">
            <Icon name="eye" />
            <span>תצוגה מקדימה</span>
            <span className="soon-tag">בקרוב</span>
          </NavLink>
        </nav>
        <div className="s-who"><span>גרסת קורס: נתונים בדויים, עוד בלי כניסה</span></div>
      </aside>
      <main className="s-main">
        <div className="s-inner"><Outlet /></div>
      </main>
    </div>
  )
}

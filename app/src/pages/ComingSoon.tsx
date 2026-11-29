// A screen from the plan that is not built yet. It can be seen in screens-spec.html.
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

export function ComingSoon({ title }: { title: string }) {
  const h1 = useRef<HTMLHeadingElement>(null)
  useEffect(() => { document.title = `${title} · פרשה בהפסקה` }, [title])
  return (
    <div className="s-soon glass-card">
      <span className="lq" style={{ width: 56, height: 56, fontSize: '1.5rem' }} aria-hidden="true">…</span>
      <h1 className="s-h1" ref={h1}>{title}: בקרוב</h1>
      <p>המסך הזה עוד לא נבנה. אפשר לראות איך הוא ייראה באפיון המסכים.</p>
      <Link className="s-btn" to="/schools">לבתי הספר</Link>
    </div>
  )
}

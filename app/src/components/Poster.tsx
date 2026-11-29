// The "screen" of a parasha: deep glossy navy with its name, like screens-spec.html.
import type { Content } from '../lib/types'

export function Poster({ id, name, content, big }: { id: number; name: string; content?: Content; big?: boolean }) {
  const style = { '--x': `${20 + (id * 37) % 60}%`, '--y': `${25 + (id * 23) % 45}%` } as React.CSSProperties
  if (!content) {
    return (
      <div className="s-poster none" style={style} role="img" aria-label={`פרשת ${name}: חסר תוכן`}>
        <small>פרשת {name}</small><b>חסר תוכן</b>
      </div>
    )
  }
  const kind = content.kind === 'image' ? 'תמונה' : 'סרטון'
  return (
    <div className={`s-poster ${content.kind === 'image' ? 'img' : ''}`} style={style} role="img" aria-label={`תצוגה מקדימה: פרשת ${name}, ${kind}`}>
      <small>פרשת השבוע</small><b>{name}</b>
      {!big && <span className="kind">{content.kind === 'image' ? 'תמונה' : content.duration || 'סרטון'}</span>}
    </div>
  )
}

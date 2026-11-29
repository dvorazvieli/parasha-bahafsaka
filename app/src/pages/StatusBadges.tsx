// Status in a word, not only in color (accessibility rule).
import { endsSoon, status, STATUS_LABEL } from '../lib/schools'
import type { School } from '../lib/types'

export function StatusBadges({ school }: { school: Pick<School, 'end_date' | 'is_trial'> }) {
  const st = status(school)
  return (
    <>
      <span className={`s-badge ${st}`}>{STATUS_LABEL[st]}</span>
      {endsSoon(school) && <span className="s-badge soon">מסתיים בקרוב</span>}
    </>
  )
}

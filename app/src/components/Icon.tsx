// The site's icons: Phosphor, regular weight (a thin line, no fill).
// Three are our own drawing (users, inbox, moon), chosen over Phosphor's, with the same thin line (1.5).
// Phosphor comes from the app's own bundle (@phosphor-icons/react), not from an outside server.
import type { ReactNode } from 'react'
import {
  CalendarDots, ClockCounterClockwise, EnvelopeSimple, FilmStrip, MonitorPlay, GraduationCap, PencilSimple,
  PersonArmsSpread, Plus, SignOut, Sun, UploadSimple, X,
} from '@phosphor-icons/react'

const PHOSPHOR = {
  out: SignOut,
  film: FilmStrip,
  school: GraduationCap,
  preview: MonitorPlay, // a screen with play: what the school sees (no eye icons)
  x: X,
  up: UploadSimple,
  plus: Plus,
  edit: PencilSimple,
  cal: CalendarDots,
  sun: Sun,
  mail: EnvelopeSimple,
  a11y: PersonArmsSpread,
  log: ClockCounterClockwise,
}

const OWN: Record<'users' | 'inbox' | 'moon', ReactNode> = {
  users: <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />,
  inbox: (
    <>
      <path d="M22 12h-6l-2 3h-4l-2-3H2" />
      <path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z" />
    </>
  ),
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
}

export type IconName = keyof typeof PHOSPHOR | keyof typeof OWN

export function Icon({ name }: { name: IconName }) {
  if (name in OWN) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {OWN[name as keyof typeof OWN]}
      </svg>
    )
  }
  const P = PHOSPHOR[name as keyof typeof PHOSPHOR]
  return <P aria-hidden="true" />
}

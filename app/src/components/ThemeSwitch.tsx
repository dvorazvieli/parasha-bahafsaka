// Light or dark, for the system screens only (the home page is always dark).
// The choice is remembered in this browser (localStorage). Default: dark, like the brand.
import { useEffect, useState } from 'react'
import { Icon } from './Icon'

export type Theme = 'dark' | 'light'
const KEY = 'theme'

export function useSystemTheme() {
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'))
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'light') root.dataset.theme = 'light'
    else delete root.dataset.theme
    localStorage.setItem(KEY, theme)
    return () => { delete root.dataset.theme } // leaving the system (e.g. to the home page): back to dark
  }, [theme])
  return [theme, setTheme] as const
}

export function ThemeSwitch({ theme, setTheme }: { theme: Theme; setTheme: (t: Theme) => void }) {
  const light = theme === 'light'
  return (
    <button type="button" className="s-mode" aria-pressed={light} onClick={() => setTheme(light ? 'dark' : 'light')}>
      <Icon name={light ? 'moon' : 'sun'} />
      {light ? 'מצב כהה' : 'מצב בהיר'}
    </button>
  )
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { applyA11y } from './components/AccessibilityMenu'

applyA11y() // the saved accessibility choices, before the first paint
// the saved light/dark choice, before the first paint (only inside the system: the home page and the statement are always dark)
if (localStorage.getItem('theme') === 'light' && !['/', '/accessibility'].includes(location.pathname)) document.documentElement.dataset.theme = 'light'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)

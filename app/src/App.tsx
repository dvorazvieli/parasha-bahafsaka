// The routes. The owner's screens share one frame with the menu.
// Screens not built yet show "בקרוב" (they can be seen in screens-spec.html).
import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { installGlobalErrorHandlers } from './lib/error-logging/install-global-handlers'
import { CookieNotice } from './components/CookieNotice'
import { OwnerShell } from './components/OwnerShell'
import { ToastProvider } from './components/Toast'
import { AboutPage } from './pages/AboutPage'
import { AccessibilityPage } from './pages/AccessibilityPage'
import { ContentsPage } from './pages/ContentsPage'
import { Home } from './pages/Home'
import { LeadsPage } from './pages/LeadsPage'
import { ActionLogPage, ErrorLogPage } from './pages/LogPages'
import { NotFoundPage } from './pages/NotFoundPage'
import { PreviewPage } from './pages/PreviewPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { SchoolPage } from './pages/SchoolPage'
import { SchoolsPage } from './pages/SchoolsPage'
import { TermsPage } from './pages/TermsPage'
import { UsersPage } from './pages/UsersPage'

export default function App() {
  useEffect(() => { installGlobalErrorHandlers() }, [])
  return (
    <ToastProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/accessibility" element={<AccessibilityPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route element={<OwnerShell />}>
          <Route path="/schools" element={<SchoolsPage />} />
          <Route path="/schools/:id" element={<SchoolPage />} />
          <Route path="/contents" element={<ContentsPage />} />
          <Route path="/leads" element={<LeadsPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/weekly" element={<PreviewPage />} />
          <Route path="/admin/logs" element={<ActionLogPage />} />
          <Route path="/admin/errors" element={<ErrorLogPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <CookieNotice />
    </ToastProvider>
  )
}

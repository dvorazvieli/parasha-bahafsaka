// The routes. The owner's screens share one frame with the menu.
// Screens not built yet show "בקרוב" (they can be seen in screens-spec.html).
import { Navigate, Route, Routes } from 'react-router-dom'
import { OwnerShell } from './components/OwnerShell'
import { ToastProvider } from './components/Toast'
import { ComingSoon } from './pages/ComingSoon'
import { ContentsPage } from './pages/ContentsPage'
import { LeadsPage } from './pages/LeadsPage'
import { SchoolPage } from './pages/SchoolPage'
import { SchoolsPage } from './pages/SchoolsPage'

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        {/* the home page moves here next; until then the system opens on the first screen built */}
        <Route path="/" element={<Navigate to="/contents" replace />} />
        <Route element={<OwnerShell />}>
          <Route path="/schools" element={<SchoolsPage />} />
          <Route path="/schools/:id" element={<SchoolPage />} />
          <Route path="/contents" element={<ContentsPage />} />
          <Route path="/leads" element={<LeadsPage />} />
          <Route path="/weekly" element={<ComingSoon title="תצוגה מקדימה" />} />
          <Route path="*" element={<ComingSoon title="המסך לא נמצא" />} />
        </Route>
      </Routes>
    </ToastProvider>
  )
}

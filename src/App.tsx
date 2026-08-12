import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { AthleteLayout } from '@/components/athlete/AthleteLayout'
import { ProtectedCoachRoute } from '@/components/ProtectedCoachRoute'
import { ProtectedClientRoute } from '@/components/ProtectedClientRoute'
import { CoachLoginPage } from '@/pages/admin/CoachLoginPage'
import { ClientsListPage } from '@/pages/admin/ClientsListPage'
import { ClientDetailPage } from '@/pages/admin/ClientDetailPage'
import { LibraryPage } from '@/pages/admin/LibraryPage'
import { ActivatePage } from '@/pages/athlete/ActivatePage'
import { LoginPage } from '@/pages/athlete/LoginPage'
import { SessionPage } from '@/pages/athlete/SessionPage'
import { ResumePage } from '@/pages/athlete/ResumePage'
import { HistoryPage } from '@/pages/athlete/HistoryPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/activer/:token" element={<ActivatePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedClientRoute />}>
          <Route element={<AthleteLayout />}>
            <Route path="/" element={<SessionPage />} />
            <Route path="/resume" element={<ResumePage />} />
            <Route path="/historique" element={<HistoryPage />} />
          </Route>
        </Route>

        <Route path="/admin/login" element={<CoachLoginPage />} />
        <Route element={<ProtectedCoachRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<ClientsListPage />} />
            <Route path="/admin/clients/:id" element={<ClientDetailPage />} />
            <Route path="/admin/library" element={<LibraryPage />} />
          </Route>
        </Route>
      </Routes>
      <Toaster />
    </BrowserRouter>
  )
}

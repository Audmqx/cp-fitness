import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, Route, RouterProvider, Routes } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { AthleteLayout } from '@/components/athlete/AthleteLayout'
import { ProtectedCoachRoute } from '@/components/ProtectedCoachRoute'
import { ProtectedClientRoute } from '@/components/ProtectedClientRoute'
import { HomePage } from '@/pages/HomePage'
import { RecipesPage } from '@/pages/RecipesPage'
import { LegalNoticePage } from '@/pages/LegalNoticePage'
import { CrashPage, NotFoundPage } from '@/pages/MessagePage'
import { PricingPage } from '@/pages/PricingPage'
import { PrivacyPage } from '@/pages/PrivacyPage'
import { ActivatePage } from '@/pages/athlete/ActivatePage'
import { LoginPage } from '@/pages/athlete/LoginPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { SessionPage } from '@/pages/athlete/SessionPage'
import { ResumePage } from '@/pages/athlete/ResumePage'
import { FollowUpPage } from '@/pages/athlete/FollowUpPage'
import { CoachPage } from '@/pages/athlete/CoachPage'
import { PhotosPage } from '@/pages/athlete/PhotosPage'
import { HealthCheckPage } from '@/pages/athlete/HealthCheckPage'
import { HealthConsentPage } from '@/pages/athlete/HealthConsentPage'

// Chargées à la demande : le dashboard coach embarque Chart.js, inutile au bundle
// athlète (PWA offline-first, doit rester léger).
const CoachLoginPage = lazy(() => import('@/pages/admin/CoachLoginPage').then((m) => ({ default: m.CoachLoginPage })))
const ClientsListPage = lazy(() => import('@/pages/admin/ClientsListPage').then((m) => ({ default: m.ClientsListPage })))
const ClientDetailPage = lazy(() => import('@/pages/admin/ClientDetailPage').then((m) => ({ default: m.ClientDetailPage })))
const AccountPage = lazy(() => import('@/pages/admin/AccountPage').then((m) => ({ default: m.AccountPage })))
const TemplatesPage = lazy(() => import('@/pages/admin/TemplatesPage').then((m) => ({ default: m.TemplatesPage })))
const TemplateEditorPage = lazy(() => import('@/pages/admin/TemplateEditorPage').then((m) => ({ default: m.TemplateEditorPage })))
const LibraryPage = lazy(() => import('@/pages/admin/LibraryPage').then((m) => ({ default: m.LibraryPage })))

function AdminPageFallback() {
  return <p className="p-6 text-sm text-muted-foreground">Chargement…</p>
}

function AppRoutes() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/tarifs" element={<PricingPage />} />
        <Route path="/recettes" element={<RecipesPage />} />
        <Route path="/mentions-legales" element={<LegalNoticePage />} />
        <Route path="/confidentialite" element={<PrivacyPage />} />
        <Route path="/activer/:token" element={<ActivatePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage space="client" />} />
        <Route path="/nouveau-mot-de-passe/:token" element={<ResetPasswordPage space="client" />} />
        <Route path="/admin/mot-de-passe-oublie" element={<ForgotPasswordPage space="coach" />} />
        <Route path="/admin/nouveau-mot-de-passe/:token" element={<ResetPasswordPage space="coach" />} />
        <Route element={<ProtectedClientRoute />}>
          <Route element={<AthleteLayout />}>
            <Route path="/entrainement" element={<SessionPage />} />
            <Route path="/entrainement/suivi" element={<FollowUpPage />} />
            <Route path="/entrainement/resume" element={<ResumePage />} />
            <Route path="/entrainement/historique" element={<Navigate to="/entrainement/suivi?vue=historique" replace />} />
            <Route path="/entrainement/photos" element={<PhotosPage />} />
            <Route path="/entrainement/coach" element={<CoachPage />} />
            <Route path="/entrainement/questionnaire" element={<HealthCheckPage />} />
            <Route path="/entrainement/sante" element={<HealthConsentPage />} />
          </Route>
        </Route>

        <Route
          path="/admin/login"
          element={
            <Suspense fallback={<AdminPageFallback />}>
              <CoachLoginPage />
            </Suspense>
          }
        />
        <Route element={<ProtectedCoachRoute />}>
          <Route element={<AdminLayout />}>
            <Route
              path="/admin"
              element={
                <Suspense fallback={<AdminPageFallback />}>
                  <ClientsListPage />
                </Suspense>
              }
            />
            <Route
              path="/admin/clients/:id"
              element={
                <Suspense fallback={<AdminPageFallback />}>
                  <ClientDetailPage />
                </Suspense>
              }
            />
            <Route
              path="/admin/library"
              element={
                <Suspense fallback={<AdminPageFallback />}>
                  <LibraryPage />
                </Suspense>
              }
            />
            <Route
              path="/admin/library/modeles"
              element={
                <Suspense fallback={<AdminPageFallback />}>
                  <TemplatesPage />
                </Suspense>
              }
            />
            <Route
              path="/admin/library/modeles/:id"
              element={
                <Suspense fallback={<AdminPageFallback />}>
                  <TemplateEditorPage />
                </Suspense>
              }
            />
            <Route
              path="/admin/compte"
              element={
                <Suspense fallback={<AdminPageFallback />}>
                  <AccountPage />
                </Suspense>
              }
            />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster />
    </>
  )
}

// Un « data router » est nécessaire à useBlocker (avertissement avant de quitter sans enregistrer).
const router = createBrowserRouter([{ path: '*', element: <AppRoutes />, errorElement: <CrashPage /> }])

export default function App() {
  return <RouterProvider router={router} />
}

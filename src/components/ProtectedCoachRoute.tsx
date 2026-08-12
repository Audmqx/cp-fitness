import { Navigate, Outlet } from 'react-router-dom'
import { useCoachAuth } from '@/stores/useCoachAuth'

export function ProtectedCoachRoute() {
  const token = useCoachAuth((state) => state.token)
  if (!token) {
    return <Navigate to="/admin/login" replace />
  }
  return <Outlet />
}

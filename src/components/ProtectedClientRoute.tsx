import { Navigate, Outlet } from 'react-router-dom'
import { useClientAuth } from '@/stores/useClientAuth'

export function ProtectedClientRoute() {
  const token = useClientAuth((state) => state.token)
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}

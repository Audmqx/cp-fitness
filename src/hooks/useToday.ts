import { useEffect, useState } from 'react'
import { sameDay } from '@/lib/today'

/** Date du jour, remise à jour quand l'application, restée ouverte, est rouverte un autre jour. */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date())

  useEffect(() => {
    const refresh = () => setToday((current) => (sameDay(current, new Date()) ? current : new Date()))
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  return today
}

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'

export function OnlineStatusBadge() {
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  return (
    <Badge variant={online ? 'secondary' : 'destructive'}>
      {online ? 'En ligne' : 'Hors-ligne'}
    </Badge>
  )
}

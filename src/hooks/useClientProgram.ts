import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { fetchClientProgram, type ClientProgramView } from '@/api/clientApi'
import { currentOwner, getCachedProgram, setCachedProgram } from '@/db/local'

const SLOW_NETWORK_MS = 3000

/**
 * Programme du client. Sans réseau, ou si le serveur met plus de 3 secondes, la copie gardée sur l'appareil
 * s'affiche ; une réponse tardive ne change rien à l'écran, pour ne pas modifier une séance déjà commencée.
 */
export function useClientProgram() {
  const [program, setProgram] = useState<ClientProgramView | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const owner = currentOwner()
      const fresh = fetchClientProgram().then(async (data) => {
        await setCachedProgram(data, owner)
        return data
      })
      fresh.catch(() => undefined)
      const cached = await getCachedProgram()
      const tooSlow = new Promise<null>((resolve) => setTimeout(() => resolve(null), SLOW_NETWORK_MS))
      try {
        setProgram(cached ? ((await Promise.race([fresh, tooSlow])) ?? cached) : await fresh)
      } catch {
        setProgram(cached)
        if (!cached) {
          toast.error('Impossible de charger le programme. Réessayez avec du réseau.')
        }
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  return { program, loading }
}

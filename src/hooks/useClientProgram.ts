import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { fetchClientProgram, type ClientProgramView } from '@/api/clientApi'
import { getCachedProgram, setCachedProgram } from '@/db/local'

/** Programme du client, ou sa dernière copie gardée sur l'appareil quand il n'y a pas de réseau. */
export function useClientProgram() {
  const [program, setProgram] = useState<ClientProgramView | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchClientProgram()
        await setCachedProgram(data)
        setProgram(data)
      } catch {
        const cached = await getCachedProgram()
        setProgram(cached)
        if (!cached) {
          toast.error('Impossible de charger le programme, réessaie en ligne')
        }
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  return { program, loading }
}

import { toast } from 'sonner'
import { currentOwner } from '@/db/local'
import { getQueuedMessages, queueMessage } from '@/db/messages'
import { syncMessages } from '@/hooks/useOfflineSync'
import type { NewMessage } from '@/lib/messages'
import { useHealthConsent } from '@/stores/useHealthConsent'
import { useMessages } from '@/stores/useMessages'

const WAIT_MS = 8000

/**
 * Garde le message sur l'appareil, l'envoie, puis dit ce qui s'est vraiment passé : « envoyé » seulement après la réponse
 * du serveur. Renvoie false si rien n'a été gardé : la saisie doit rester à l'écran.
 */
export async function postMessage(message: Omit<NewMessage, 'clientUuid' | 'writtenAt'>, sentText: string): Promise<boolean> {
  // Un message peut parler de santé : rien n'est gardé, même sur le téléphone, sans accord.
  if (useHealthConsent.getState().consent?.status !== 'granted') {
    toast.error('Message non envoyé : donnez d’abord votre accord dans « Mes données de santé ».')
    return false
  }
  const clientUuid = crypto.randomUUID()
  try {
    await queueMessage({ ...message, clientUuid, writtenAt: new Date().toISOString() }, currentOwner())
  } catch {
    toast.error('Message non enregistré. Réessayez.')
    return false
  }

  const sending = syncMessages().catch(() => undefined)
  void sending.then(() => useMessages.getState().load())
  await Promise.race([sending, new Promise((resolve) => setTimeout(resolve, WAIT_MS))])

  const left = (await getQueuedMessages()).find((item) => item.clientUuid === clientUuid)
  if (!left) toast.success(sentText)
  else if (left.refused) toast.error('Votre coach n’a pas reçu ce message. Prévenez-le autrement.', { duration: 10_000 })
  else toast.info('Pas encore envoyé : votre message est gardé sur ce téléphone et partira avec le réseau.', { duration: 8000 })
  return true
}

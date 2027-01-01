import { toast } from 'sonner'
import { currentOwner } from '@/db/local'
import { queueMessage } from '@/db/messages'
import { syncNow } from '@/hooks/useOfflineSync'
import type { NewMessage } from '@/lib/messages'
import { useMessages } from '@/stores/useMessages'

/** Garde le message sur l'appareil, puis l'envoie. Sans réseau, il part tout seul plus tard. */
export async function postMessage(message: Omit<NewMessage, 'clientUuid' | 'writtenAt'>): Promise<boolean> {
  try {
    await queueMessage({ ...message, clientUuid: crypto.randomUUID(), writtenAt: new Date().toISOString() }, currentOwner())
  } catch {
    toast.error('Message non enregistré. Réessayez.')
    return false
  }
  if (!navigator.onLine) toast.info('Pas de réseau : votre message est gardé sur ce téléphone et partira tout seul.')
  void syncNow().then(() => useMessages.getState().load())
  return true
}

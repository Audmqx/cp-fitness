export type ClosedReason = 'minor' | 'coach' | 'consent' | 'ended'
export type MessageKind = 'question' | 'discomfort' | 'checkin'

export interface MessageData {
  energy?: number
  difficulty?: 'easy' | 'right' | 'hard'
  pain?: boolean
  zone?: string | null
}

export interface Message {
  id: number
  clientUuid: string | null
  fromCoach: boolean
  kind: MessageKind | 'reply'
  exercise: string | null
  body: string | null
  data: MessageData | null
  read: boolean
  createdAt: string
}

/** Ce que le client envoie, gardé sur l'appareil tant que le serveur ne l'a pas reçu. */
export interface NewMessage {
  clientUuid: string
  kind: MessageKind
  writtenAt: string
  exercise?: string | null
  body?: string | null
  data?: MessageData | null
}

/** Ce qui attend le coach, dans l'ordre où le traiter. */
export interface TodoItem {
  type: MessageKind | 'medical' | 'ending' | 'forgotten' | 'silent'
  clientId: number
  clientName: string
  messageId: number | null
  logId: number | null
  text: string | null
  zone: string | null
  exercise: string | null
  /** Réponses du point de la semaine. */
  data: MessageData | null
  /** Échanges écrits ouverts : le coach peut répondre tout de suite. */
  canReply: boolean
  date: string
}

export const ENERGY = ['Très fatigué(e)', 'Plutôt fatigué(e)', 'Ça va', 'En forme', 'En pleine forme']

export const DIFFICULTY = { easy: 'Trop faciles', right: 'Bien dosées', hard: 'Trop dures' } as const

const TITLES: Record<Message['kind'], string> = {
  question: 'Question',
  discomfort: 'Gêne ou douleur',
  checkin: 'Point de la semaine',
  reply: '',
}

/** Première ligne d'un message : sa nature et l'exercice concerné. */
export function messageTitle(message: Pick<Message, 'kind' | 'exercise'>): string {
  return [TITLES[message.kind], message.exercise].filter(Boolean).join(' · ')
}

/** Réponses du formulaire, une ligne par question. */
export function messageDetails({ kind, data }: Pick<Message, 'kind' | 'data'>): string[] {
  if (!data) return []
  if (kind === 'discomfort') return data.zone ? [`Zone : ${data.zone}`] : []
  return [
    data.energy ? `Forme : ${ENERGY[data.energy - 1]}` : '',
    data.difficulty ? `Séances : ${DIFFICULTY[data.difficulty]}` : '',
    data.pain === undefined ? '' : data.pain ? `Gêne : ${data.zone || 'oui'}` : 'Aucune gêne',
  ].filter(Boolean)
}

/** Le point de la semaine est proposé sur l'accueil à partir du vendredi, quand la semaine est presque finie. */
export function checkinTime(today: Date): boolean {
  return [5, 6, 0].includes(today.getDay())
}

/** Échange le plus récent en haut, mais chaque réponse du coach toujours sous la demande qui la précède. */
export function latestExchangeFirst<T extends Pick<Message, 'fromCoach'>>(messages: T[]): T[] {
  const exchanges: T[][] = []
  for (const message of messages) {
    const current = exchanges.at(-1)
    if (message.fromCoach && current) current.push(message)
    else exchanges.push([message])
  }
  return exchanges.reverse().flat()
}

import { createApi, CLIENT_TOKEN_KEY, forgetClientSession, noteExpiredSession, SESSION_EXPIRED } from './http'
import type { ClientWeek } from '@/lib/meal-week'
import type { SessionLoad } from '@/lib/follow-up'
import type { DayNeeds } from '@/lib/meal-portions'
import type { MeasureLog, PlannedExercise, ProgramData, ProgramSession } from './coachApi'
import { HEALTH_CONSENT_VERSION, type HealthConsent } from '@/lib/health-consent'
import type { ClosedReason, Message, NewMessage } from '@/lib/messages'
import { PHOTO_CONSENT_VERSION, type PhotoAlbum, type PhotoView } from '@/lib/photos'
import type { PerformedSession } from '@/lib/today'
import type { LastPerformance } from '@/lib/workout'

export const clientApi = createApi(CLIENT_TOKEN_KEY, () => {
  noteExpiredSession()
  forgetClientSession()
  window.location.href = `/login${SESSION_EXPIRED}`
})

export interface ClientProgramView {
  client: { name: string }
  coach: { name: string; phone: string | null }
  messagesOpen?: boolean
  /** Photos d'évolution ouvertes par le coach, client majeur. */
  photosOffered?: boolean
  sessions: ProgramSession[]
  // Les champs facultatifs sont absents d'un programme gardé hors ligne par une ancienne version.
  startDate?: string | null
  phases?: ProgramData['phases']
  weeklySchedule?: ProgramData['weeklySchedule']
  nutrition?: Omit<ProgramData['nutrition'], 'macros' | 'exampleDay' | 'exampleDayNeeds' | 'week'> & {
    macros: Partial<ProgramData['nutrition']['macros']> | null
    exampleDayNeeds?: DayNeeds | null
    week?: ClientWeek | null
  }
  loadProgress?: ProgramData['loadProgress']
  sessionLoads?: SessionLoad[]
  /** null : pas d'accord santé en cours. */
  measureLog?: MeasureLog | null
  lastPerformances?: LastPerformance[]
  recentSessions?: PerformedSession[]
}

export interface WorkoutLogEntry {
  clientUuid: string
  performedAt: string
  sessionId?: string | null
  sessionLabel: string | null
  durationMinutes: number | null
  sets: Record<string, { load: string; reps: string; note: string }[]>
  planned?: PlannedExercise[]
  totalSets: number
  totalKg: number | null
  rating: number | null
  /** null : pas de réponse, ou pas d'accord santé. */
  painPresent: boolean | null
  painZone: string | null
  comment: string | null
}

export interface WorkoutLogSyncResult {
  clientUuid: string
  status: 'created' | 'duplicate'
}

export interface ClientSession {
  token: string
  clientId: number
}

export async function activateClient(token: string, password: string) {
  const { data } = await clientApi.post<ClientSession>('/client/activate', { token, password })
  return data
}

export async function clientLogin(email: string, password: string) {
  const { data } = await clientApi.post<ClientSession>('/client/login', { email, password })
  return data
}

export async function requestPasswordReset(email: string) {
  await clientApi.post('/client/forgot-password', { email })
}

export async function resetClientPassword(token: string, password: string) {
  const { data } = await clientApi.post<ClientSession>('/client/reset-password', { token, password })
  return data
}

export async function clientLogout() {
  await clientApi.post('/client/logout')
}

export async function fetchHealthConsent() {
  const { data } = await clientApi.get<HealthConsent>('/client/health-consent')
  return data
}

export async function answerHealthConsent(granted: boolean) {
  const { data } = await clientApi.post<HealthConsent>('/client/health-consent', {
    granted,
    textVersion: HEALTH_CONSENT_VERSION,
  })
  return data
}

/** Seul le résultat part : les réponses restent sur l'écran du client. */
export async function sendHealthCheck(result: 'clear' | 'medical') {
  const { data } = await clientApi.post<HealthConsent>('/client/health-check', { result })
  return data
}

export async function fetchClientProgram() {
  const { data } = await clientApi.get<ClientProgramView>('/client/program')
  return data
}

export async function fetchClientWorkoutLogs(page = 1) {
  const { data } = await clientApi.get<{ data: unknown[]; current_page: number; last_page: number }>(
    '/client/workout-logs',
    { params: { page } },
  )
  return data
}

export async function syncWorkoutLogs(logs: WorkoutLogEntry[]) {
  const { data } = await clientApi.post<{ results: WorkoutLogSyncResult[] }>('/client/workout-logs/sync', { logs })
  return data.results
}

export interface MessageThread {
  /** Pourquoi les échanges sont fermés ; null s'ils sont ouverts. */
  closed: ClosedReason | null
  checkinDone: boolean
  messages: Message[]
}

export async function fetchMessages() {
  const { data } = await clientApi.get<MessageThread>('/client/messages')
  return data
}

/** `dropped` : écrit avant un refus sur les données de santé, le serveur ne le garde pas. */
export async function sendMessage(message: NewMessage) {
  const { data } = await clientApi.post<{ status: 'created' | 'duplicate' | 'dropped' }>('/client/messages', message)
  return data
}

export async function markMessagesRead(upTo: number) {
  await clientApi.post('/client/messages/read', { upTo })
}

export async function fetchPhotos() {
  const { data } = await clientApi.get<PhotoAlbum>('/client/photos')
  return data
}

export async function answerPhotoConsent(granted: boolean) {
  const { data } = await clientApi.post<PhotoAlbum>('/client/photo-consent', {
    granted,
    textVersion: PHOTO_CONSENT_VERSION,
    // Le bouton d'accord reste bloqué tant que la case n'est pas cochée.
    adultAlone: granted,
  })
  return data
}

export async function uploadPhoto(photo: Blob, takenOn: string, view: PhotoView) {
  const form = new FormData()
  form.append('takenOn', takenOn)
  form.append('view', view)
  form.append('photo', photo, 'photo.jpg')
  const { data } = await clientApi.post<PhotoAlbum>('/client/photos', form)
  return data
}

export async function fetchPhotoImage(id: number) {
  const { data } = await clientApi.get<Blob>(`/client/photos/${id}`, { responseType: 'blob' })
  return data
}

export async function deletePhoto(id: number) {
  const { data } = await clientApi.delete<PhotoAlbum>(`/client/photos/${id}`)
  return data
}

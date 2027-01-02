import { toast } from 'sonner'
import { createApi, COACH_TOKEN_KEY, SESSION_EXPIRED } from './http'
import { hasUnsavedChanges } from '@/hooks/useUnsavedChanges'
import type { ClosedReason, Message, TodoItem } from '@/lib/messages'
import type { PhotoAlbum } from '@/lib/photos'
import type { SessionLoad } from '@/lib/follow-up'
import type { HealthConsent } from '@/lib/health-consent'
import type { MealGoal } from '@/lib/meals'
import type { SavedDayNeeds } from '@/lib/meal-portions'
import type { MealWeek } from '@/lib/meal-week'
import type { ProgramTemplate, TemplateContent } from '@/lib/templates'
import type { CardioTestRow, MobilityRow, MuscleRow, StrengthTestRow } from '@/lib/protocols'

export const coachApi = createApi(COACH_TOKEN_KEY, () => {
  // Quitter la page effacerait la saisie : on se reconnecte dans un autre onglet, puis on enregistre ici.
  if (hasUnsavedChanges()) {
    // Après le message d'échec de la page, pour rester devant lui.
    setTimeout(() => toast.warning('Votre connexion a expiré. Votre saisie est toujours là.', {
      id: 'session-expired',
      description: 'Reconnectez-vous dans un nouvel onglet, puis revenez ici et enregistrez.',
      descriptionClassName: '!text-foreground/80',
      duration: Infinity,
      classNames: { actionButton: '!h-11 !px-3' },
      action: { label: 'Se reconnecter', onClick: () => window.open(`/admin/login${SESSION_EXPIRED}`, '_blank') },
    }))
    return
  }
  window.location.href = `/admin/login${SESSION_EXPIRED}`
})

export interface CoachProfile {
  id: number
  name: string
  email: string
  phone: string | null
  logoPath: string | null
}

export interface ClientSummary {
  id: number
  name: string
  email: string | null
  status: 'invited' | 'active' | 'archived'
  /** Accompagnement terminé. */
  ended: boolean
  level: string | null
  updatedAt: string
  lastSessionAt: string | null
}

export interface ClientProfile {
  id: number
  name: string
  email: string | null
  phone: string | null
  sex: string | null
  age: number | null
  heightCm: number | null
  weightKg: number | null
  level: string | null
  programDurationWeeks: number | null
  status: 'invited' | 'active' | 'archived'
  /** Échanges écrits proposés à ce client. */
  messaging: boolean
  /** Photos d'évolution ouvertes pour ce client : fermées au départ. */
  photos: boolean
  coachingEndedOn: string | null
  /** Bilan sans suite : la fiche entière est effacée 3 mois après la date, au lieu d'un an. */
  noFollowUp: boolean
  lastPhotoOn: string | null
  healthConsent: HealthConsent
}

/** `seen` : avis médical montré. `null` : reposer les questions. */
export type HealthCheckUpdate = { healthCheck: 'seen' | null }

export interface ProgramExerciseRow {
  exercise: string
  sets: string
  reps: string
  rir: string
  rest: string
  load: string
  note: string
  videoUrl: string
}

export interface ProgramBlock {
  title: string
  isText: boolean
  rows?: ProgramExerciseRow[]
  lines?: string[]
}

export interface ProgramSession {
  id: string
  label: string
  subtitle: string
  blocks: ProgramBlock[]
}

export type MeasureGroup = 'body' | 'test' | 'feeling'

export interface MeasureMetric {
  id: string
  label: string
  unit: string
  group: MeasureGroup
  /** Gardée chez le coach : jamais envoyée au client. */
  hidden?: boolean
}

export interface MeasureLog {
  metrics: MeasureMetric[]
  /** Un relevé par date ; `values` : identifiant de la mesure → valeur. */
  records: { date: string; values: Record<string, number | null> }[]
}

export interface ProgramData {
  objectives: {
    primary: string
    secondary: string
    constraints: string
    healthNotes: string
    otherDetails: string
    motivation: string
  }
  measurements: { waist: number | null; hips: number | null; bodyFat: number | null }
  metabolism: { activityPro: string; activitySport: string; activityNeat: string }
  /** `allergies` : aliments à éviter, familles (AVOID_GROUPS) ou ingrédients. Donnée de santé. */
  nutritionAnamnesis: { diet: string; allergies: string[]; aversions: string }
  healthAnamnesis: {
    tags: string[]
    history: string
    medications: string
    injuries: string
    smoking: string
    alcohol: string
  }
  painPoints: { zone: string; type: string; intensity: string; trigger: string }[]
  postureProtocol: {
    frontView: string
    sideView: string
    backView: string
    observation: string
    mobility: MobilityRow[]
    muscle: MuscleRow[]
    attentionNotes: string
  }
  physicalTests: { cardio: CardioTestRow[]; strength: StrengthTestRow[] }
  /** Premier jour du programme (AAAA-MM-JJ). */
  startDate?: string | null
  phases: { label: string; weeks: number; description: string; intensityPct: number; color: string }[]
  weeklySchedule: { day: string; description: string; color: string; sessionId?: string }[]
  sessions: ProgramSession[]
  nutrition: {
    macros: { kcal: number; protein: number; carbs: number; fat: number; fiber: number }
    meals: { name: string; recipe: string; items: { name: string; protein: number; carbs: number; fat: number; fiber: number }[] }[]
    rules: string[]
    supplements: { name: string; dose: string; timing: string; note: string }[]
    /** Objectif de la semaine type montrée au client ; absent ou null : rien n'est montré. */
    exampleDay?: MealGoal | null
    /** Calories et protéines visées (donnée de santé). Null : rien n'est montré. */
    exampleDayNeeds?: SavedDayNeeds | null
    /** Plats de la semaine, sans les aliments à éviter (donnée de santé). */
    week?: MealWeek | null
  }
  weeklyTracking: {
    dayLabels: string[]
    weeks: { daysDone: boolean[]; fatigueScore: number; comment: string }[]
  }
  loadProgress: { label: string; values: (number | null)[]; color: string }[]
  measureLog: MeasureLog
  wellbeing: Record<string, { initial: number; current: number }>
  monthlyMetrics: { label: string; start: number; current: number; unit: string; step: number; direction: string }[]
}

export interface WorkoutLog {
  id: number
  performedAt: string
  sessionId?: string | null
  sessionLabel: string | null
  durationMinutes: number | null
  sets: Record<string, { load: string; reps: string; note: string }[]>
  /** Ce qui était prévu ce jour-là. Absent des anciennes séances. */
  planned?: PlannedExercise[] | null
  totalSets: number
  totalKg: number | null
  rating: number | null
  /** null : pas de réponse, ou pas d'accord santé. */
  painPresent: boolean | null
  painZone: string | null
  comment: string | null
}

export interface PlannedExercise {
  exercise: string
  sets: string | null
  reps: string | null
  load: string | null
  rir: string | null
}

export interface LibraryData {
  /** Version enregistrée, renvoyée telle quelle à l'enregistrement. */
  revision?: number
  exercises: {
    name: string
    muscleGroup: string
    /** Matériel, séparé par « + » s'il en faut plusieurs. Absent des exercices enregistrés avant ce champ. */
    equipment?: string
    sets: string
    reps: string
    rir: string
    rest: string
    note: string
    videoUrl: string
  }[]
  foods: { name: string; category: string; protein: number; carbs: number; fat: number; fiber: number; kcal: number }[]
}

export async function coachLogin(email: string, password: string) {
  const { data } = await coachApi.post<{ token: string }>('/coach/login', { email, password })
  return data.token
}

export async function requestCoachPasswordReset(email: string) {
  await coachApi.post('/coach/forgot-password', { email })
}

export async function resetCoachPassword(token: string, password: string) {
  const { data } = await coachApi.post<{ token: string }>('/coach/reset-password', { token, password })
  return data.token
}

export async function changeCoachPassword(currentPassword: string, password: string) {
  await coachApi.put('/coach/account/password', { currentPassword, password })
}

export async function coachLogout() {
  await coachApi.post('/coach/logout')
}

export async function fetchCoachMe() {
  const { data } = await coachApi.get<CoachProfile>('/coach/me')
  return data
}

/** `currentPassword` est obligatoire pour changer l'adresse e-mail. */
export async function updateCoachAccount(
  payload: Partial<Pick<CoachProfile, 'name' | 'email' | 'phone'>> & { currentPassword?: string },
) {
  const { data } = await coachApi.put<CoachProfile>('/coach/account', payload)
  return data
}

/** Partie du programme que le client voit et qui peut rester en brouillon. */
export type ClientVersion = Pick<ProgramData, 'startDate' | 'sessions' | 'phases' | 'weeklySchedule' | 'nutrition'>

export interface ClientFile {
  client: ClientProfile
  /** Avec le brouillon du coach s'il y en a un. */
  program: ProgramData
  /** Augmente à chaque enregistrement. */
  revision: number
  /** Ce que voit le client tant qu'un brouillon attend ; null : il voit `program`. */
  clientVersion: ClientVersion | null
}

/** Version enregistrée entre-temps sur un autre écran, si c'est la raison du refus. */
export function savedElsewhere<T>(error: unknown): T | null {
  const response = (error as { response?: { status?: number; data?: { current?: T } } }).response
  return response?.status === 409 ? (response.data?.current ?? null) : null
}

export async function fetchClients() {
  const { data } = await coachApi.get<ClientSummary[]>('/coach/clients')
  return data
}

export async function createClient(payload: Partial<ClientProfile> & { parentalConsent?: true }) {
  const { data } = await coachApi.post<{ client: ClientProfile; inviteLink: string; emailSent: boolean }>(
    '/coach/clients',
    payload,
  )
  return data
}

export async function fetchClient(id: number) {
  const { data } = await coachApi.get<ClientFile>(`/coach/clients/${id}`)
  return data
}

export async function updateClient(id: number, payload: Partial<ClientProfile> & Partial<HealthCheckUpdate>) {
  const { data } = await coachApi.put<ClientProfile>(`/coach/clients/${id}`, payload)
  return data
}

export async function deleteClient(id: number) {
  await coachApi.delete(`/coach/clients/${id}`)
}

export async function eraseHealthData(id: number) {
  const { data } = await coachApi.delete<ClientFile>(`/coach/clients/${id}/health-data`)
  return data
}

export async function saveProgram(id: number, program: ProgramData, { revision, draft }: { revision: number; draft: boolean }) {
  const { data } = await coachApi.put<ProgramData & Omit<ClientFile, 'client' | 'program'> & Pick<ClientProfile, 'healthConsent' | 'weightKg'>>(
    `/coach/clients/${id}/program`,
    { ...program, revision, draft },
  )
  const { healthConsent, weightKg, revision: savedRevision, clientVersion, ...saved } = data
  return { program: saved as ProgramData, revision: savedRevision, clientVersion, healthConsent, weightKg }
}

/** Abandonne le brouillon et repart de ce que voit le client. */
export async function discardDraft(id: number, revision: number) {
  const { data } = await coachApi.delete<ClientFile>(`/coach/clients/${id}/draft`, { params: { revision } })
  return data
}

export async function resendInvite(id: number) {
  const { data } = await coachApi.post<{ inviteLink: string; emailSent: boolean }>(
    `/coach/clients/${id}/invite/resend`,
  )
  return data
}

export async function fetchClientWorkoutLogs(id: number, page = 1) {
  const { data } = await coachApi.get<{ data: WorkoutLog[]; current_page: number; last_page: number }>(
    `/coach/clients/${id}/workout-logs`,
    { params: { page } },
  )
  return data
}

/** Courbes de charge calculées à partir des séances faites. */
export async function fetchSessionLoads(id: number) {
  const { data } = await coachApi.get<SessionLoad[]>(`/coach/clients/${id}/session-loads`)
  return data
}

export async function fetchLibrary() {
  const { data } = await coachApi.get<LibraryData>('/coach/library')
  return data
}

export async function saveLibrary(library: LibraryData) {
  const { data } = await coachApi.put<LibraryData>('/coach/library', library)
  return data
}

export async function fetchTemplates() {
  const { data } = await coachApi.get<ProgramTemplate[]>('/coach/templates')
  return data
}

export async function createTemplate(template: TemplateContent) {
  const { data } = await coachApi.post<ProgramTemplate>('/coach/templates', template)
  return data
}

export async function updateTemplate({ id, ...template }: ProgramTemplate) {
  const { data } = await coachApi.put<ProgramTemplate>(`/coach/templates/${id}`, template)
  return data
}

export async function deleteTemplate(id: number) {
  await coachApi.delete(`/coach/templates/${id}`)
}

export interface CoachThread {
  closed: ClosedReason | null
  messages: Message[]
}

export async function fetchTodo() {
  const { data } = await coachApi.get<TodoItem[]>('/coach/todo')
  return data
}

export async function fetchThread(clientId: number) {
  const { data } = await coachApi.get<CoachThread>(`/coach/clients/${clientId}/messages`)
  return data
}

/** `upTo` : dernière demande vue à l'écran ; une demande arrivée entre-temps reste à lire. */
export async function sendReply(clientId: number, body: string, upTo: number) {
  const { data } = await coachApi.post<CoachThread>(`/coach/clients/${clientId}/messages`, { body, upTo })
  return data
}

export async function markMessagesRead(clientId: number, ids: number[]) {
  await coachApi.post(`/coach/clients/${clientId}/messages/read`, { ids })
}

export async function markPainHandled(logId: number) {
  await coachApi.post(`/coach/workout-logs/${logId}/pain-handled`)
}

export async function fetchClientPhotos(clientId: number) {
  const { data } = await coachApi.get<PhotoAlbum>(`/coach/clients/${clientId}/photos`)
  return data
}

export async function fetchClientPhotoImage(clientId: number, id: number) {
  const { data } = await coachApi.get<Blob>(`/coach/clients/${clientId}/photos/${id}`, { responseType: 'blob' })
  return data
}

export async function deleteClientPhoto(clientId: number, id: number) {
  const { data } = await coachApi.delete<PhotoAlbum>(`/coach/clients/${clientId}/photos/${id}`)
  return data
}

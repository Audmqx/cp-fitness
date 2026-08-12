import { createApi, CLIENT_TOKEN_KEY } from './http'
import type { ProgramSession } from './coachApi'

export const clientApi = createApi(CLIENT_TOKEN_KEY, () => {
  window.location.href = '/login'
})

export interface ClientProgramView {
  client: { name: string }
  coach: { name: string; phone: string | null }
  sessions: ProgramSession[]
}

export interface WorkoutLogEntry {
  clientUuid: string
  performedAt: string
  durationMinutes: number | null
  sets: Record<string, { load: string; reps: string; note: string }[]>
  totalSets: number
  totalKg: number | null
  rating: number | null
  painPresent: boolean
  painZone: string | null
  comment: string | null
}

export interface WorkoutLogSyncResult {
  clientUuid: string
  status: 'created' | 'duplicate'
}

export async function activateClient(token: string, password: string) {
  const { data } = await clientApi.post<{ token: string }>('/client/activate', { token, password })
  return data.token
}

export async function clientLogin(email: string, password: string) {
  const { data } = await clientApi.post<{ token: string }>('/client/login', { email, password })
  return data.token
}

export async function clientLogout() {
  await clientApi.post('/client/logout')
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

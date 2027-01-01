import type { ProgramBlock, ProgramExerciseRow } from '@/api/coachApi'
import { normalize, type LibraryExercise } from './library.ts'
import { appendSessions, copySchedule, type PlanData } from './sessions.ts'

export interface TemplateContent extends PlanData {
  name: string
  description: string
  level: string
}

export interface ProgramTemplate extends TemplateContent {
  id: number
  revision: number
}

/** Copie indépendante d'un modèle, prête à être ajoutée au programme d'un client. */
export function planFromTemplate(template: PlanData): PlanData {
  const sessions = appendSessions([], template.sessions, { keepPersonal: true })
  return {
    sessions,
    phases: structuredClone(template.phases),
    weeklySchedule: copySchedule(template.weeklySchedule, template.sessions, sessions),
  }
}

/** Programme rempli : le remplacer demande une confirmation. */
export function hasPlan(plan: PlanData): boolean {
  return plan.sessions.length > 0 || plan.phases.length > 0 || plan.weeklySchedule.some((item) => (item.description ?? '').trim() !== '')
}

/**
 * Modèle tiré du programme d'un client. Charges et notes personnelles partent ; une note technique revient de la
 * bibliothèque. Les textes libres ne sont gardés que si le coach le demande, pour relecture.
 */
export function templateFromPlan(plan: PlanData, library: LibraryExercise[], { keepTexts }: { keepTexts: boolean }): PlanData {
  const notes = new Map(library.map((exercise) => [normalize(exercise.name), exercise.note ?? '']))
  const cleanRow = (row: ProgramExerciseRow): ProgramExerciseRow => ({ ...row, load: '', note: notes.get(normalize(exerciseCode(row.exercise).name)) ?? '' })
  const cleanBlock = (block: ProgramBlock): ProgramBlock => ({ ...block, rows: block.rows?.map(cleanRow) })
  const sessions = appendSessions([], plan.sessions, { keepPersonal: true }).map((session) => ({
    ...session,
    subtitle: keepTexts ? session.subtitle : '',
    blocks: session.blocks.filter((block) => keepTexts || !block.isText).map(cleanBlock),
  }))
  const schedule = copySchedule(plan.weeklySchedule, plan.sessions, sessions)
  return {
    sessions,
    phases: plan.phases.map((phase) => ({ ...phase, description: keepTexts ? phase.description : '' })),
    weeklySchedule: keepTexts
      ? schedule
      : schedule.flatMap((item) => {
          const session = sessions.find(({ id }) => id === item.sessionId)
          return session ? [{ ...item, description: session.label }] : []
        }),
  }
}

/** Sépare le repère de superset (« A1 ») du nom de l'exercice. */
export function exerciseCode(text: string): { code: string; name: string } {
  const match = /^([A-Za-z]\d+)[\s.:)–-]+(.+)$/.exec((text ?? '').trim())
  return match ? { code: match[1], name: match[2] } : { code: '', name: (text ?? '').trim() }
}

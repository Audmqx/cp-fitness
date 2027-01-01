import type { StarterTemplate } from '@/lib/starter-templates'
import type { TemplateContent } from '@/lib/templates'

export function templateSummary({ level, sessions, phases, place }: TemplateContent & Partial<Pick<StarterTemplate, 'place'>>): string {
  const weeks = phases.reduce((sum, phase) => sum + (Number(phase.weeks) || 0), 0)
  const count = weeks > 0 ? `${weeks} semaine${weeks > 1 ? 's' : ''}` : ''
  // Le nom d'un modèle proposé dit déjà son niveau et ses séances.
  const parts = place ? [place, count] : [level, `${sessions.length} séance${sessions.length > 1 ? 's' : ''}`, count]
  return parts.filter(Boolean).join(', ')
}

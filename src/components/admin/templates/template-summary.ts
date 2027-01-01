import type { TemplateContent } from '@/lib/templates'

export function templateSummary({ level, sessions, phases }: TemplateContent): string {
  const weeks = phases.reduce((sum, phase) => sum + (Number(phase.weeks) || 0), 0)
  return [level, `${sessions.length} séance${sessions.length > 1 ? 's' : ''}`, weeks > 0 ? `${weeks} semaines` : ''].filter(Boolean).join(', ')
}

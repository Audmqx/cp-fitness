import type { ProgramData } from '@/api/coachApi'

export interface Limit {
  label: string
  text: string
}

/** Points à respecter, réunis depuis la fiche. Blessures et douleurs : seulement avec l'accord santé du client. */
export function programLimits(program: ProgramData, healthAllowed: boolean, minor = false): Limit[] {
  const pains = program.painPoints.map((pain) => [pain.zone, pain.trigger].map((text) => (text ?? '').trim()).filter(Boolean).join(', ')).filter(Boolean)
  return [
    { label: 'Blessures', text: healthAllowed ? program.healthAnamnesis.injuries : '' },
    { label: 'Douleurs', text: healthAllowed ? pains.join(' ; ') : '' },
    { label: 'Attention', text: healthAllowed && !minor ? program.postureProtocol?.attentionNotes : '' },
    { label: 'À respecter', text: program.objectives.constraints },
    { label: 'Matériel', text: program.objectives.motivation },
  ]
    .map(({ label, text }) => ({ label, text: (text ?? '').trim() }))
    .filter(({ text }) => text !== '')
}

import type { ProgramData } from '@/api/coachApi'

export function normalizeProgram(program: ProgramData): ProgramData {
  return {
    ...program,
    postureProtocol: {
      frontView: program.postureProtocol?.frontView ?? '',
      backView: program.postureProtocol?.backView ?? '',
      observation: program.postureProtocol?.observation ?? '',
      mobility: program.postureProtocol?.mobility ?? [],
      muscle: program.postureProtocol?.muscle ?? [],
      attentionNotes: program.postureProtocol?.attentionNotes ?? '',
    },
    physicalTests: {
      cardio: program.physicalTests?.cardio ?? [],
      strength: program.physicalTests?.strength ?? [],
    },
    weeklyTracking: {
      dayLabels: program.weeklyTracking?.dayLabels ?? ['Lundi A', 'Mercredi B', 'Vendredi C'],
      weeks: program.weeklyTracking?.weeks ?? [],
    },
    wellbeing: program.wellbeing ?? {},
    monthlyMetrics: program.monthlyMetrics ?? [],
    invoice: {
      number: program.invoice?.number ?? '',
      date: program.invoice?.date ?? '',
      type: program.invoice?.type ?? 'Devis',
      validity: program.invoice?.validity ?? '30 jours',
      provider: program.invoice?.provider ?? '',
      client: program.invoice?.client ?? '',
      notes: program.invoice?.notes ?? '',
      tvaPercent: program.invoice?.tvaPercent ?? 0,
      lines: program.invoice?.lines ?? [],
    },
  }
}

import type { ProgramData } from '@/api/coachApi'

export function normalizeProgram(program: ProgramData): ProgramData {
  return {
    ...program,
    metabolism: {
      activityPro: program.metabolism?.activityPro ?? 'bureau',
      activitySport: program.metabolism?.activitySport ?? 's34',
      activityNeat: program.metabolism?.activityNeat ?? 'n0',
    },
    healthAnamnesis: {
      tags: program.healthAnamnesis?.tags ?? [],
      history: program.healthAnamnesis?.history ?? '',
      medications: program.healthAnamnesis?.medications ?? '',
      injuries: program.healthAnamnesis?.injuries ?? '',
      smoking: program.healthAnamnesis?.smoking ?? '',
      alcohol: program.healthAnamnesis?.alcohol ?? '',
    },
    postureProtocol: {
      frontView: program.postureProtocol?.frontView ?? '',
      sideView: program.postureProtocol?.sideView ?? '',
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
    nutrition: {
      ...program.nutrition,
      macros: {
        kcal: program.nutrition?.macros?.kcal ?? 0,
        protein: program.nutrition?.macros?.protein ?? 0,
        carbs: program.nutrition?.macros?.carbs ?? 0,
        fat: program.nutrition?.macros?.fat ?? 0,
        fiber: program.nutrition?.macros?.fiber ?? 0,
      },
      meals: program.nutrition?.meals ?? [],
      rules: program.nutrition?.rules ?? [],
      supplements: program.nutrition?.supplements ?? [],
    },
  }
}

import type { ProgramData } from '@/api/coachApi'
import { normalizeMeasureLog } from '@/lib/measures'
import { withTexts } from '@/lib/sessions'
import { withoutSessionLetters } from '@/lib/schedule'

export function normalizeProgram(program: ProgramData): ProgramData {
  return {
    ...program,
    startDate: program.startDate ?? null,
    sessions: withTexts(program.sessions),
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
    nutritionAnamnesis: {
      diet: program.nutritionAnamnesis?.diet ?? '',
      allergies: program.nutritionAnamnesis?.allergies ?? [],
      aversions: program.nutritionAnamnesis?.aversions ?? '',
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
      dayLabels: withoutSessionLetters(program.weeklyTracking?.dayLabels ?? ['Lundi', 'Mercredi', 'Vendredi']),
      weeks: program.weeklyTracking?.weeks ?? [],
    },
    wellbeing: program.wellbeing ?? {},
    monthlyMetrics: program.monthlyMetrics ?? [],
    measureLog: normalizeMeasureLog(program.measureLog),
    nutrition: {
      ...program.nutrition,
      // Plus d'objectif chiffré dans le dossier : les anciens s'effacent au prochain enregistrement.
      macros: { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
      meals: program.nutrition?.meals ?? [],
      rules: program.nutrition?.rules ?? [],
      supplements: program.nutrition?.supplements ?? [],
    },
  }
}

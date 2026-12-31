import type { ProgramData } from '@/api/coachApi'

type Meal = ProgramData['nutrition']['meals'][number]

export function hasContent(meal: Meal): boolean {
  return Boolean(meal.name || meal.recipe || meal.items?.length)
}

/** Vrai si enregistrer montrerait au client des repas nouveaux ou modifiés. Retirer un repas ne montre rien de plus. */
export function showsNewMeals(program: ProgramData, saved: ProgramData | null): boolean {
  const known = new Set((saved?.nutrition.meals ?? []).map((meal) => JSON.stringify(meal)))
  return program.nutrition.meals.some((meal) => hasContent(meal) && !known.has(JSON.stringify(meal)))
}

/** Repas déjà montrés au client et inchangés à l'écran : un repas retiré ou modifié disparaît de son espace. */
export function unchangedMeals(program: ProgramData, saved: ProgramData | null): Meal[] {
  const current = new Set(program.nutrition.meals.map((meal) => JSON.stringify(meal)))
  return (saved?.nutrition.meals ?? []).filter((meal) => current.has(JSON.stringify(meal)))
}

export function withMeals(program: ProgramData, meals: Meal[]): ProgramData {
  return { ...program, nutrition: { ...program.nutrition, meals } }
}

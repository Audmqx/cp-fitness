import { EXTRA, recipeTotals, type DayNeeds } from './meal-portions.ts'
import { isAllowed, isAvoided, recipeById, SLOT_RECIPES, SLOTS, type Recipe } from './meals.ts'

export const WEEK_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] as const

/** Semaine type que lit le client : pour chaque jour, le numéro des quatre plats dans l'ordre de SLOTS. */
export interface ClientWeek {
  days: string[][]
  /** Faux : ne jamais ajouter de petit-suisse pour compléter les protéines. */
  dairy: boolean
}

export interface MealWeek extends ClientWeek {
  /** Aliments évités quand la semaine a été faite : s'il en manque un, le serveur ne la montre pas. Jamais envoyé au client. */
  avoid: string[]
}

/** Aliments ajoutés depuis : la semaine doit être revue avant d'être montrée. */
export const notYetAvoided = (week: MealWeek, avoid: readonly string[]) => avoid.filter((item) => !(week.avoid ?? []).includes(item))

/** Sous ce nombre de plats possibles pour un repas, le coach est prévenu que les mêmes reviennent souvent. */
const FEW = 3
const TRIES = 1500

/** Suite de nombres entre 0 et 1, toujours la même pour un même départ (mulberry32). */
function randomFrom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** `count` plats au hasard, sans répétition tant que la liste le permet. */
function draw(recipes: readonly Recipe[], count: number, random: () => number): Recipe[] {
  const drawn: Recipe[] = []
  while (drawn.length < count) {
    const round = recipes.map((recipe) => ({ recipe, rank: random() })).toSorted((a, b) => a.rank - b.rank)
    drawn.push(...round.map(({ recipe }) => recipe))
  }
  return drawn.slice(0, count)
}

const hasEggs = (recipe: Recipe) => recipe.ingredients.some(([name]) => name === 'Œufs')

/** Protéines par kcal d'une journée, avant de régler les quantités. */
function density(day: Recipe[]): number {
  const totals = day.map(recipeTotals)
  return totals.reduce((sum, { protein }) => sum + protein, 0) / totals.reduce((sum, { kcal }) => sum + kcal, 0)
}

/** Manque de protéines d'une journée : compte d'autant plus qu'il est grand. */
function lacking(day: Recipe[], needs: DayNeeds): number {
  const gap = Math.max(0, 1 - (density(day) * needs.kcal) / needs.protein)
  return gap * 5 + gap ** 2 * 60
}

/**
 * Ce qui cloche dans une semaine : 0 quand tout est varié, avec 2 ou 3 poissons (dont un gras), 2 repas de légumes secs ou
 * plus, et assez de protéines chaque jour pour les besoins.
 */
function faults(days: Recipe[][], needs: DayNeeds): number {
  const mains = days.flatMap((day) => [day[1], day[3]])
  const count = (family: string) => mains.filter((recipe) => recipe.family.startsWith(family)).length
  const sameFamily = days.filter((day) => day[1].family === day[3].family).length
  const eggsTwice = days.filter((day) => day.filter(hasEggs).length > 1).length
  const fish = count('poisson')
  const variety =
    sameFamily * 3 +
    eggsTwice +
    Math.max(0, 2 - fish) * 2 +
    Math.max(0, fish - 3) +
    (count('poisson gras') > 0 ? 0 : 2) +
    Math.max(0, 2 - count('légumes secs')) * 2
  // La variété pèse plus que quelques grammes de protéines.
  return variety * 3 + days.reduce((sum, day) => sum + lacking(day, needs), 0)
}

const allowedFor = (avoid: readonly string[]) => SLOT_RECIPES.map((recipes) => recipes.filter((recipe) => isAllowed(recipe, avoid)))

/** Plats possibles pour un repas (rang dans SLOTS). */
export const choicesFor = (slot: number, avoid: readonly string[]) => allowedFor(avoid)[slot]

/** Repas sans aucun plat possible, et repas où il en reste très peu. */
export function weekLimits(avoid: readonly string[]) {
  const names = (test: (count: number) => boolean) => SLOTS.filter((_, slot) => test(allowedFor(avoid)[slot].length))
  return { none: names((count) => count === 0), few: names((count) => count > 0 && count < FEW) }
}

const dairyAllowed = (avoid: readonly string[]) => !isAvoided(EXTRA, avoid)

/** Semaine variée sans les aliments à éviter. Même `seed`, même semaine. Null : un repas n'a plus aucun plat possible. */
export function buildWeek(avoid: readonly string[], seed: number, needs: DayNeeds): MealWeek | null {
  const [breakfasts, mains, snacks] = allowedFor(avoid)
  if (!breakfasts.length || !mains.length || !snacks.length) return null
  const random = randomFrom(seed)
  let best: { days: Recipe[][]; score: number } | null = null
  for (let attempt = 0; attempt < TRIES && best?.score !== 0; attempt++) {
    const morning = draw(breakfasts, 7, random)
    const dishes = draw(mains, 14, random)
    const snack = draw(snacks, 7, random)
    const days = WEEK_DAYS.map((_, day) => [morning[day], dishes[day * 2], snack[day], dishes[day * 2 + 1]])
    const score = faults(days, needs)
    if (!best || score < best.score) best = { days, score }
  }
  const week = best && { days: best.days.map((day) => day.map(({ id }) => id)), dairy: dairyAllowed(avoid), avoid: [...avoid] }
  if (!week || avoid.length === 0) return week
  // Partir d'une semaine sans contrainte et remplacer un à un les plats interdits donne parfois mieux.
  const adjusted = withoutAvoided(buildWeek([], seed, needs)!, avoid, needs)
  const score = (candidate: MealWeek) => faults(candidate.days.map((_, day) => dayRecipes(candidate, day)!), needs)
  return adjusted && score(adjusted) < score(week) ? adjusted : week
}

/** Garde la semaine et remplace seulement les plats devenus interdits, par un plat proche et pas encore prévu si possible. */
export function withoutAvoided(week: MealWeek, avoid: readonly string[], needs: DayNeeds): MealWeek | null {
  const allowed = allowedFor(avoid)
  if (allowed.some((recipes) => recipes.length === 0)) return null
  const days = week.days.map((day) => [...day])
  for (const day of days) {
    for (const [slot, id] of day.entries()) {
      const current = recipeById(id)
      if (current && isAllowed(current, avoid)) continue
      const other = slot === 1 || slot === 3 ? recipeById(day[slot === 1 ? 3 : 1]) : undefined
      const used = days.flat()
      const score = (recipe: Recipe) =>
        used.filter((usedId) => usedId === recipe.id).length * 2 +
        (recipe.family === other?.family ? 3 : 0) +
        (recipe.family === current?.family ? 0 : 1) +
        lacking(day.flatMap((dish, at) => (at === slot ? recipe : (recipeById(dish) ?? []))), needs)
      day[slot] = allowed[slot].reduce((a, b) => (score(b) < score(a) ? b : a)).id
    }
  }
  return { days, dairy: dairyAllowed(avoid), avoid: [...avoid] }
}

/** Les quatre plats d'un jour. Null si la semaine vient d'une autre version du site. */
export function dayRecipes(week: ClientWeek, day: number): Recipe[] | null {
  const recipes = (week.days[day] ?? []).flatMap((id) => recipeById(id) ?? [])
  return recipes.length === SLOTS.length ? recipes : null
}

/** Rang du jour dans WEEK_DAYS, à l'heure de l'appareil. */
export const weekDayIndex = (date: Date) => (date.getDay() + 6) % 7

import type { LibraryData, ProgramData } from '@/api/coachApi'
import { FOOD_CATALOG, RAW_FOODS, type CatalogFood } from './food-catalog.ts'
import { normalize } from './library.ts'

export type LibraryFood = LibraryData['foods'][number]
export type MealItem = ProgramData['nutrition']['meals'][number]['items'][number]

export const NUTRIENTS = ['protein', 'carbs', 'fat', 'fiber'] as const
type Nutrients = Record<(typeof NUTRIENTS)[number], number>

const round1 = (value: number) => Math.round(value * 10) / 10

/** Calories calculées comme sur les étiquettes européennes : glucides sans les fibres, comptées à part. */
export function energyKcal({ protein, carbs, fat, fiber }: Nutrients): number {
  return (Number(protein) || 0) * 4 + (Number(carbs) || 0) * 4 + (Number(fat) || 0) * 9 + (Number(fiber) || 0) * 2
}

export function mealKcal(items: Nutrients[]): number {
  return Math.round(items.reduce((total, item) => total + energyKcal(item), 0))
}

// « Barre 20g protéines » : le poids des protéines n'est pas celui de l'aliment.
const PORTION = /(\d+(?:[.,]\d+)?)\s*(?:g|ml)\b(?!\s*(?:de\s+)?prot)/i
const COOKING = /\b(crue?s?|cuite?s?)\b/i
const PERCENT = /\d+(?:[.,]\d+)?\s*%/g

/**
 * Poids auquel correspondent les valeurs d'un aliment, lu dans son nom : « Poulet 150g » → 150, « Poulet » → 100.
 * `null` si le nom parle d'une pièce ou d'une cuillère (« Banane (1) ») : on compte alors en portions.
 */
export function foodGrams(name: string): number | null {
  const text = (name ?? '').replace(PERCENT, '')
  const match = text.match(PORTION)
  if (match) return Number(match[1].replace(',', '.')) || null
  return /\d/.test(text) ? null : 100
}

/** Même texte pour « œuf » et « oeuf », « d'avoine » et « d’avoine ». */
const plain = (text: string) => normalize(text).replace(/œ/g, 'oe').replace(/’/g, "'")

/** Vrai si le nom ou la catégorie contient tous les mots cherchés. */
export function matchesFood(food: LibraryFood, query: string): boolean {
  const text = plain(`${food.name} ${food.category}`)
  return plain(query).split(/\s+/).every((word) => text.includes(word))
}

/** « pour 100 g », ou « la portion » si le poids n'est pas connu. */
export function foodBasis(name: string): string {
  const grams = foodGrams(name)
  return grams ? `pour ${grams.toLocaleString('fr-FR')} g` : 'la portion'
}

export function foodSummary(food: LibraryFood): string {
  const grams = (value: number) => `${(Number(value) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} g`
  return `${Math.round(food.kcal)} kcal, protéines ${grams(food.protein)}, glucides ${grams(food.carbs)}, lipides ${grams(food.fat)}, fibres ${grams(food.fiber)}`
}

/** Nom sans poids ni nombre de pièces, en gardant cru ou cuit : « Riz (100 g cru) » → « Riz cru ». */
function baseName(name: string): string {
  let cooking = ''
  return name
    .replace(/\s*\(([^)]*)\)/g, (text, inside: string) => {
      if (!PORTION.test(inside)) return text
      cooking = inside.match(COOKING)?.[0] ?? ''
      return cooking ? ` ${cooking}` : ''
    })
    .replace(PORTION, '')
    .replace(/\b\d+\/\d+\b/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** `quantity` : des grammes si le poids de l'aliment est connu, sinon un nombre de portions. */
export function itemFromFood(food: LibraryFood, quantity: number): MealItem {
  const grams = foodGrams(food.name)
  const factor = grams ? quantity / grams : quantity
  const base = grams ? baseName(food.name) : food.name.trim()
  const amount = quantity.toLocaleString('fr-FR')
  return {
    name: grams ? `${base} (${amount} g)` : quantity === 1 ? base : `${base} × ${amount}`,
    protein: round1((Number(food.protein) || 0) * factor),
    carbs: round1((Number(food.carbs) || 0) * factor),
    fat: round1((Number(food.fat) || 0) * factor),
    fiber: round1((Number(food.fiber) || 0) * factor),
  }
}

/** Nom sans le poids, les accents ni la ponctuation, pour rapprocher « Riz blanc cuit 150g » de « Riz blanc, cuit ». */
function nameKey(name: string): string {
  return plain(name)
    .replace(PORTION, '')
    .replace(/\s*%/g, '%')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim()
}

const BY_NAME = new Map(FOOD_CATALOG.flatMap((food) => [food.name, ...(food.aliases ?? [])].map((name) => [nameKey(name), food] as const)))

export function findReference(name: string): CatalogFood | undefined {
  return BY_NAME.get(nameKey(name))
}

const COOKED_BY_RAW = new Map(Object.entries(RAW_FOODS).map(([raw, cooked]) => [nameKey(raw), findReference(cooked)]))

const RAW = /\bcrue?s?\b/
const DRY = /\bsec(?:s|hes?)?\b/
const EATEN_COOKED = /viande|volaille|poisson|oeuf|feculent|legumineuse|glucide|proteine/

/** Version cuite d'un aliment enregistré cru ou sec alors qu'il ne se mange que cuit. */
function cookedVersion(name: string): CatalogFood | undefined {
  const key = nameKey(name)
  const known = COOKED_BY_RAW.get(key)
  if (known || BY_NAME.has(key) || !(RAW.test(key) || DRY.test(key))) return known
  const base = key.replace(RAW, '').replace(DRY, '').replace(/\bpoids\b/, '').replace(/\s+/g, ' ').trim()
  for (const state of ['', ' cuit', ' cuite', ' cuits', ' cuites', ' cru', ' crue', ' crus', ' crues']) {
    const food = COOKED_BY_RAW.get(base + state) ?? BY_NAME.get(base + state)
    if (food && EATEN_COOKED.test(plain(food.category))) return food
  }
  return undefined
}

/** Aliment cru dont la version cuite n'est pas connue : au coach de décider. */
function isUnknownRaw({ name, category }: LibraryFood): boolean {
  const key = nameKey(name)
  if (BY_NAME.has(key) || cookedVersion(name) || /jambon|saucisson|grisons|abricot|figue|raisin|datte|fruit/.test(key)) return false
  return EATEN_COOKED.test(plain(category)) ? RAW.test(key) || DRY.test(key) : RAW.test(key) && !/legume|fruit|lait|fromage/.test(plain(category))
}

/** Positions des aliments crus : ceux à remplacer par leur version cuite, et ceux dont elle n'est pas connue. */
export function rawFoodIndexes(foods: LibraryFood[]): { known: number[]; unknown: number[] } {
  const indexes = (test: (food: LibraryFood) => boolean) => foods.flatMap((food, index) => (test(food) ? [index] : []))
  return { known: indexes((food) => cookedVersion(food.name) !== undefined), unknown: indexes(isUnknownRaw) }
}

/**
 * Ce que devient chaque aliment choisi : sa version cuite pour le même poids, ou `null` s'il disparaît, parce que la version
 * cuite est inconnue ou déjà dans la liste.
 */
export function cookFoods(foods: LibraryFood[], indexes: number[]): Map<number, LibraryFood | null> {
  const present = new Set(foods.map((food) => findReference(food.name)))
  const result = new Map<number, LibraryFood | null>()
  for (const index of indexes) {
    const food = foods[index]
    const cooked = cookedVersion(food.name)
    result.set(index, !cooked || present.has(cooked) ? null : { ...food, ...valuesFor(cooked, foodGrams(food.name) ?? 100) })
    present.add(cooked)
  }
  return result
}

export function toLibraryFood({ name, category, protein, carbs, fat, fiber, kcal }: CatalogFood): LibraryFood {
  return { name, category, protein, carbs, fat, fiber, kcal }
}

/** Aliments proposés dont ni le nom ni un nom voisin n'est déjà dans la bibliothèque. */
export function missingFoods(foods: LibraryFood[]): LibraryFood[] {
  const present = new Set(foods.map((food) => findReference(food.name)))
  return FOOD_CATALOG.filter((food) => !present.has(food)).map(toLibraryFood)
}

export interface FoodIssue {
  index: number
  /** Calories attendues d'après les macros. */
  expectedKcal: number
  /** Aliment de la table Ciqual reconnu, et ses valeurs pour le même poids. */
  reference?: string
  suggestion?: Omit<LibraryFood, 'category'>
}

/** Nom et valeurs d'un aliment de la table pour un poids donné. */
function valuesFor(reference: CatalogFood, grams: number) {
  const factor = grams / 100
  return {
    name: `${reference.name}${grams === 100 ? '' : ` (${grams} g)`}`,
    protein: round1(reference.protein * factor),
    carbs: round1(reference.carbs * factor),
    fat: round1(reference.fat * factor),
    fiber: round1(reference.fiber * factor),
    kcal: Math.round(reference.kcal * factor),
  }
}

/** Aliments dont seules les calories sont contrôlées : comptés à la pièce, ou absents de la table Ciqual. */
export function uncheckedFoods(foods: LibraryFood[]): LibraryFood[] {
  return foods.filter((food) => food.name?.trim() && !cookedVersion(food.name) && !(findReference(food.name) && foodGrams(food.name)))
}

const far = (value: number, expected: number, margin: number, share: number) =>
  Math.abs((Number(value) || 0) - expected) > Math.max(margin, expected * share)

function checkFood(food: LibraryFood, index: number): FoodIssue | null {
  if (!food.name?.trim()) return null
  const expectedKcal = Math.round(energyKcal(food))
  const reference = findReference(food.name)
  const grams = foodGrams(food.name)
  if (!reference || !grams) return far(food.kcal, expectedKcal, 15, 0.15) ? { index, expectedKcal } : null

  const factor = grams / 100
  // Un nom qui ne dit pas « cru » ou « cuit » prend celui de la table, sinon la pesée serait ambiguë.
  const vague = COOKING.test(reference.name) && !COOKING.test(food.name)
  const values = valuesFor(reference, grams)
  const suggestion = vague ? values : { ...values, name: food.name }
  // Marges larges : un écart normal entre deux produits ne doit pas être signalé.
  const off =
    NUTRIENTS.some((key) => far(food[key], suggestion[key], Math.max(1, 4 * factor), 0.2)) ||
    far(food.kcal, suggestion.kcal, Math.max(5, 15 * factor), 0.15)
  return off ? { index, expectedKcal, reference: reference.name, suggestion } : null
}

/** Aliments éloignés de la table Ciqual, ou dont les calories ne collent pas avec les macros. */
export function checkFoods(foods: LibraryFood[]): FoodIssue[] {
  return foods.flatMap((food, index) => checkFood(food, index) ?? [])
}

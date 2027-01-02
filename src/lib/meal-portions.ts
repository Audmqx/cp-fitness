import { calculateBmr, energyEstimates, napMultiplier, proteinGramsPerDay, type EnergyProfile } from './protocols.ts'
import { allergensOf, recipeView, type MealGoal, type Recipe } from './meals.ts'

/**
 * Quantités de la semaine type adaptées à un client : mêmes recettes, mais viande, poisson, légumes secs et laitages suivent
 * les protéines visées, et les féculents suivent les calories visées. Si elles restent trop hautes, huile, noix, fromage et chocolat baissent.
 * Légumes, fruits et œufs : inchangés.
 */

/**
 * Code Ciqual, kcal et protéines pour 100 g de partie comestible, crue sauf conserves. Table Ciqual 2025, Anses,
 * https://ciqual.anses.fr, lue le 31/12/2026. Ricotta et fruits rouges : kcal absentes, calculées avec leurs macros (UE 1169/2011).
 * Aliments proches faute de fiche exacte : semoule et lasagnes non complètes, colin = lieu jaune.
 */
export const NUTRITION: Record<string, readonly [ciqual: number, kcal: number, protein: number]> = {
  'Abricots secs': [13001, 239, 2.9],
  'Ail': [11000, 109, 5.3],
  'Amandes': [15000, 615, 22.6],
  'Ananas': [13002, 51.6, 0.2],
  'Aubergine': [20053, 22.9, 1],
  'Avocat': [13004, 203, 1.6],
  'Banane': [13005, 87.6, 1.1],
  'Beurre de cacahuète': [15202, 643, 25.4],
  'Blanc de poulet': [36017, 110, 23.4],
  'Boulgour (poids sec)': [9690, 347, 12.6],
  'Brocoli': [20057, 31.9, 2.9],
  'Carottes': [20009, 30.2, 0.8],
  'Champignons': [20010, 24.3, 2.4],
  'Chocolat noir': [31074, 591, 10.4],
  'Chou-fleur': [20016, 24.9, 1.8],
  'Citron': [13009, 24.3, 0.2],
  'Compote sans sucres ajoutés': [13187, 56.4, 1.1],
  'Concombre': [20019, 16.8, 0.7],
  'Courgettes': [20020, 16.7, 1.2],
  'Crème légère': [19431, 162, 2.6],
  'Dinde (escalope)': [36304, 108, 23.7],
  'Dos de cabillaud': [26043, 77.4, 18.1],
  'Épinards': [20059, 33.3, 2.7],
  'Escalope de poulet': [36017, 110, 23.4],
  'Feta': [12066, 284, 14.8],
  'Feuilles de lasagne (poids sec)': [9821, 381, 15.2],
  'Filet de colin': [26129, 75.5, 17.7],
  'Filet mignon de porc': [28204, 123, 21.2],
  'Flocons d’avoine': [32140, 369, 11.4],
  'Fromage blanc': [19646, 75.7, 7.1],
  'Fromage râpé': [12118, 368, 27.1],
  'Fruits rouges': [13997, 45.5, 1],
  'Galettes de blé (wraps)': [7815, 320, 8.8],
  'Graines de chia': [15047, 454, 19.5],
  'Haricots blancs en conserve, égouttés': [20511, 85.5, 5.9],
  'Haricots rouges en conserve, égouttés': [20524, 108, 8.3],
  'Haricots verts': [20061, 31.9, 1.8],
  'Huile de colza': [17130, 900, 0],
  'Huile d’olive': [17270, 899, 0.2],
  'Kiwi': [13021, 60.9, 0.9],
  'Lait': [19041, 47.7, 3.4],
  'Lait de coco': [18041, 199, 1.9],
  'Lentilles en conserve, égouttées': [20510, 90.4, 6.8],
  'Maïs': [20066, 105, 2.7],
  'Miel': [31008, 331, 0.7],
  'Moutarde': [11013, 151, 6.9],
  'Mozzarella': [19590, 227, 16.1],
  'Noix': [15005, 709, 15.7],
  'Œufs': [22000, 140, 12.8],
  'Oignon': [20034, 39, 1.1],
  'Orange': [13034, 42, 0.8],
  'Pain complet': [7110, 234, 9.5],
  'Patates douces': [4101, 81.2, 1.6],
  'Pâtes complètes (poids sec)': [9870, 353, 12.6],
  'Pavé de saumon': [26036, 193, 20.5],
  'Petit-suisse 0 %': [19663, 56.5, 9.7],
  'Petits pois': [20084, 77.9, 5.9],
  'Poire': [13037, 56.6, 0.4],
  'Pois chiches en conserve, égouttés': [20532, 122, 6.7],
  'Poireaux': [20039, 30.4, 1.5],
  'Poivrons': [20087, 33.6, 1.1],
  'Pomme': [13039, 54, 0.2],
  'Pommes de terre': [4008, 80, 2],
  'Purée de sésame (tahini)': [15203, 631, 20.3],
  'Quinoa (poids sec)': [9340, 358, 14.1],
  'Ricotta': [19585, 144.5, 8],
  'Riz complet (poids sec)': [9102, 350, 7.4],
  'Riz basmati (poids sec)': [9119, 351, 7.4],
  'Salade': [25604, 13.5, 1],
  'Sardines en conserve, égouttées': [26040, 224, 23.3],
  'Sauce soja': [11104, 39.9, 7.2],
  'Semoule complète (poids sec)': [9681, 366, 13.5],
  'Steak haché 5 %': [6250, 130, 21.9],
  'Tofu ferme': [20904, 147, 14.7],
  'Tomates': [20276, 17.5, 0.5],
  'Tomates concassées en conserve': [20169, 22.6, 1.2],
  'Yaourt nature': [19593, 50.1, 3.8],
}

/** Poids comestible moyen d'une pièce, en grammes (repères courants, pas des mesures). */
const PIECE: Record<string, number> = {
  'Abricots secs': 8, Ail: 4, Aubergine: 250, Avocat: 150, Banane: 120, Carottes: 100, Citron: 60, Concombre: 300, Courgettes: 200,
  'Galettes de blé (wraps)': 60, Kiwi: 75, Œufs: 55, Oignon: 100, Orange: 150, Poire: 150, Poireaux: 150, Poivrons: 150, Pomme: 150,
  Tomates: 120,
}

/** Portion la plus grande proposée pour un repas, en grammes. */
const PROTEIN_FOODS: Record<string, number> = {
  'Blanc de poulet': 250, 'Dinde (escalope)': 250, 'Dos de cabillaud': 250, 'Escalope de poulet': 250, 'Filet de colin': 250,
  'Filet mignon de porc': 200, 'Fromage blanc': 400, 'Haricots blancs en conserve, égouttés': 300,
  'Haricots rouges en conserve, égouttés': 300, 'Lentilles en conserve, égouttées': 300, 'Pavé de saumon': 200, 'Petit-suisse 0 %': 240,
  'Pois chiches en conserve, égouttés': 300, 'Sardines en conserve, égouttées': 150, 'Steak haché 5 %': 200, 'Tofu ferme': 250,
}
const STARCHES: Record<string, number> = {
  'Boulgour (poids sec)': 160, 'Feuilles de lasagne (poids sec)': 160, 'Flocons d’avoine': 120, 'Pain complet': 180,
  'Patates douces': 550, 'Pâtes complètes (poids sec)': 160, 'Pommes de terre': 550, 'Quinoa (poids sec)': 160,
  'Riz basmati (poids sec)': 160, 'Riz complet (poids sec)': 160, 'Semoule complète (poids sec)': 160,
}
/** Réduits de moitié au plus, jamais augmentés. */
const FATS = [
  'Amandes', 'Beurre de cacahuète', 'Chocolat noir', 'Feta', 'Fromage râpé', 'Huile de colza', 'Huile d’olive', 'Lait de coco', 'Mozzarella',
  'Noix', 'Ricotta',
]
const PULSES = /^(Haricots .* en conserve|Lentilles|Pois chiches)/
const MIN_STARCH = 25
const MIN_FACTOR = 0.5
const MAX_FACTOR = 3

/** « 1/2 c. à café » → 2,5 g. Pincées et « à volonté » : 0. */
export function quantityGrams(name: string, quantity: string): number {
  const match = quantity.match(/^(\d+)(?:\/(\d+))?\s*(.*)$/)
  if (!match || match[3].startsWith('pincée')) return 0
  const count = Number(match[1]) / Number(match[2] ?? 1)
  if (/^(g|ml)$/.test(match[3])) return count
  const oil = name.startsWith('Huile')
  if (match[3] === 'c. à soupe') return count * (oil ? 13 : 15)
  if (match[3] === 'c. à café') return count * (oil ? 4.5 : 5)
  return count * (PIECE[name] ?? 0)
}

export interface DayNeeds {
  kcal: number
  protein: number
}

export interface ExampleDaySettings {
  activity: { pro: string; sport: string; neat: string }
  proteinPerKg: number
  /** Kcal ajoutées (+) ou enlevées (−) au réglage conseillé. Absent : 0. */
  kcalAdjust?: number
}

/** Poids retenu pour les protéines : plafonné au-delà d'un IMC de 30, comme dans proteinGramsPerDay. */
export const proteinReferenceKg = (weightKg: number, heightCm: number) => Math.round(Math.min(weightKg, 30 * (heightCm / 100) ** 2))

/** Protéines proposées au départ, en g par kg. */
export const ADVISED_PROTEIN: Record<MealGoal, number> = { perte: 1.8, maintien: 1.6, masse: 1.6 }

export const KCAL_STEP = 50
/** Écart au maintien, en kcal par jour. Au-delà : surtout de la graisse en prise de masse, fatigue et perte de muscle en sèche. */
const GAP_MIN = 100
const SURPLUS_MAX = 500
const SURPLUS_MAX_SHARE = 0.2
const DEFICIT_MAX_SHARE = 0.25

export interface KcalRange {
  maintenance: number
  /** Réglage conseillé : milieu des fourchettes d'energyEstimates, ou le maintien. */
  advised: number
  min: number
  max: number
}

const downToStep = (kcal: number) => Math.floor(kcal / KCAL_STEP) * KCAL_STEP
const upToStep = (kcal: number) => Math.ceil(kcal / KCAL_STEP) * KCAL_STEP

/** Calories possibles pour cet objectif. Null : aucune quantité adaptée possible. Une sèche reste au-dessus du métabolisme de base. */
export function kcalRange(profile: EnergyProfile, goal: MealGoal, { activity }: Pick<ExampleDaySettings, 'activity'>): KcalRange | null {
  const bmr = calculateBmr(profile)
  if (bmr === null || !activity.pro || !activity.sport || !activity.neat) return null
  const estimates = energyEstimates(profile, napMultiplier(activity.pro, activity.sport, activity.neat))
  if (!estimates) return null
  const { maintenance } = estimates
  if (goal === 'maintien') return { maintenance, advised: maintenance, min: Math.max(upToStep(bmr), maintenance - GAP_MIN), max: maintenance + GAP_MIN }
  const range = goal === 'masse' ? estimates.surplus : estimates.deficit
  if (!range) return null
  const advised = Math.round((range[0] + range[1]) / 2 / KCAL_STEP) * KCAL_STEP
  return goal === 'masse'
    ? { maintenance, advised, min: maintenance + GAP_MIN, max: Math.max(advised, downToStep(maintenance + Math.min(SURPLUS_MAX, maintenance * SURPLUS_MAX_SHARE))) }
    : { maintenance, advised, min: Math.min(advised, upToStep(Math.max(bmr, maintenance * (1 - DEFICIT_MAX_SHARE)))), max: maintenance - GAP_MIN }
}

/** Calories et protéines visées, avec les kcal ajoutées ou enlevées par le coach. Null : aucune quantité adaptée possible. */
export function dayNeeds(profile: EnergyProfile, goal: MealGoal, settings: ExampleDaySettings): DayNeeds | null {
  const range = kcalRange(profile, goal, settings)
  return (
    range && {
      kcal: Math.min(range.max, Math.max(range.min, range.advised + (settings.kcalAdjust ?? 0))),
      protein: proteinGramsPerDay(profile.weightKg, profile.heightCm, settings.proteinPerKg),
    }
  )
}

/** Ce qui est enregistré dans le dossier ; le client ne reçoit que kcal et protein. */
export interface SavedDayNeeds extends DayNeeds, ExampleDaySettings {
  weightKg: number
  heightCm: number
}

interface Item {
  name: string
  quantity: string
  grams: number
}

const roundPortion = (grams: number) => (grams < 100 ? Math.round(grams / 5) * 5 : Math.round(grams / 10) * 10)

interface Factors {
  protein: number
  starch: number
  fat: number
}

function scaled({ name, quantity, grams }: Item, { protein, starch, fat }: Factors): number {
  if (FATS.includes(name)) return grams * fat
  const max = PROTEIN_FOODS[name] ?? STARCHES[name]
  if (!max || !/ g$/.test(quantity)) return grams
  if (name in PROTEIN_FOODS) return Math.min(max, grams * protein)
  return Math.min(max, Math.max(MIN_STARCH, grams * starch))
}

function totals(items: Item[], gramsOf: (item: Item) => number): DayNeeds {
  const total = { kcal: 0, protein: 0 }
  for (const item of items) {
    const [, kcal, protein] = NUTRITION[item.name] ?? [0, 0, 0]
    total.kcal += (gramsOf(item) * kcal) / 100
    total.protein += (gramsOf(item) * protein) / 100
  }
  return total
}

const BASE = new Map<string, DayNeeds>()

/** Apport d'un plat dans sa petite version. */
export function recipeTotals(recipe: Recipe): DayNeeds {
  const known = BASE.get(recipe.id)
  if (known) return known
  const items = recipeView(recipe, 'perte').ingredients.map((item) => ({ ...item, grams: quantityGrams(item.name, item.quantity) }))
  const total = totals(items, ({ grams }) => grams)
  BASE.set(recipe.id, total)
  return total
}

/** Facteur entre les deux limites qui approche le mieux la cible, la valeur augmentant avec le facteur. */
function solve(target: number, value: (factor: number) => number): number {
  let low = MIN_FACTOR
  let high = MAX_FACTOR
  for (let step = 0; step < 12; step++) {
    const middle = (low + high) / 2
    if (value(middle) < target) low = middle
    else high = middle
  }
  return (low + high) / 2
}

export const EXTRA = 'Petit-suisse 0 %'
const EXTRA_POT = 60
/** Trois pots au plus au déjeuner et au dîner. */
const EXTRA_MAX = 6

/** Quantité écrite : en grammes, ou en cuillères pour l'huile et les autres ingrédients mesurés ainsi. */
function written(item: Item, factors: Factors): { quantity: string; grams: number } {
  const target = scaled(item, factors)
  if (target === item.grams) return item
  if (item.quantity.includes('c. à')) {
    const spoon = quantityGrams(item.name, '1 c. à café')
    const count = Math.max(1, Math.round(target / spoon))
    return count * spoon >= item.grams ? item : { quantity: `${count} c. à café`, grams: count * spoon }
  }
  const grams = roundPortion(target)
  return { quantity: `${grams} ${item.quantity.endsWith('ml') ? 'ml' : 'g'}`, grams }
}

/** Cherche les facteurs. Trop de calories : les matières grasses baissent, puis les protéines, jamais sous la portion de base. */
function balance(items: Item[], needs: DayNeeds) {
  const factors: Factors = { protein: 1, starch: 1, fat: 1 }
  const totalWith = (change: Partial<Factors>) => totals(items, (item) => scaled(item, { ...factors, ...change }))
  for (let round = 0; round < 5; round++) {
    factors.protein = solve(needs.protein, (protein) => totalWith({ protein }).protein)
    factors.starch = solve(needs.kcal, (starch) => totalWith({ starch }).kcal)
    if (totalWith({ fat: 1 }).kcal > needs.kcal * 1.02) factors.fat = Math.min(1, solve(needs.kcal, (fat) => totalWith({ fat }).kcal))
  }
  if (totalWith({}).kcal > needs.kcal * 1.08) {
    factors.protein = Math.min(factors.protein, Math.max(1, solve(needs.kcal * 1.08, (protein) => totalWith({ protein }).kcal)))
  }
  return { factors, total: totals(items, (item) => written(item, factors).grams) }
}

/**
 * Les recettes d'une journée (petit-déjeuner, déjeuner, collation, dîner) avec leurs quantités adaptées, et ce que la journée
 * apporte vraiment. Des petits-suisses s'ajoutent au déjeuner et au dîner seulement s'il manque des protéines, jamais si `dairy` est faux.
 * On part des quantités « perte de poids » ou « prise de masse », selon ce qui approche le mieux les besoins.
 */
export function adaptedDay(recipes: readonly Recipe[], needs: DayNeeds, dairy = true) {
  const mealsFrom = (base: 'perte' | 'masse', pots: number) =>
    recipes.map((recipe, index) => {
      const view = recipeView(recipe, base)
      const count = index === 1 ? Math.ceil(pots / 2) : index === 3 ? Math.floor(pots / 2) : 0
      const items: Item[] = view.ingredients.map((item) => ({ ...item, grams: quantityGrams(item.name, item.quantity) }))
      if (count > 0) items.push({ name: EXTRA, quantity: `${count} pot${count > 1 ? 's' : ''} de ${EXTRA_POT} g, en dessert`, grams: count * EXTRA_POT })
      return { view, items }
    })

  // Écart aux calories d'abord, puis protéines manquantes ; à résultat voisin, le moins de pots possible.
  const gap = ({ kcal, protein }: DayNeeds, pots: number) =>
    2 * Math.abs(kcal / needs.kcal - 1) + Math.max(0, 1 - protein / needs.protein) + pots * 0.01

  const options = (['perte', 'masse'] as const).flatMap((base) =>
    Array.from({ length: dairy ? EXTRA_MAX + 1 : 1 }, (_, pots) => {
      const meals = mealsFrom(base, pots)
      const balanced = balance(meals.flatMap(({ items }) => items), needs)
      return { meals, ...balanced, gap: gap(balanced.total, pots) }
    }),
  )
  const best = options.reduce((a, b) => (b.gap < a.gap ? b : a))

  return {
    total: best.total,
    views: best.meals.map(({ view, items }) => {
      const ingredients = items.map((item) => ({ name: item.name, quantity: written(item, best.factors).quantity }))
      const drier = items.some((item) => item.name === 'Flocons d’avoine' && scaled(item, best.factors) > item.grams * 1.2)
      const manyPulses = ingredients.some(({ name, quantity }) => PULSES.test(name) && quantityGrams(name, quantity) > 250)
      const steps = [
        ...view.steps,
        ...(drier ? ['Si c’est trop épais, ajoutez un peu d’eau.'] : []),
        ...(manyPulses ? ['Si vous mangez rarement des légumes secs, commencez par une plus petite portion.'] : []),
      ]
      return { ...view, steps, ingredients, allergens: allergensOf(ingredients.map(({ name }) => name)) }
    }),
  }
}

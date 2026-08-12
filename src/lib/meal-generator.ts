// Port fidèle de la génération automatique du plan de repas
// (fonction `adaptRepas()` + base `FDB` + `calcMacros()`) de
// legacy/CP_Coaching_Premium_V15.html vers TypeScript.
//
// Mêmes constantes, mêmes seuils, mêmes recettes et le même algorithme de
// résolution de grammage que la version legacy — aucune approximation.

import { calculateMacros, type MacroTargets } from './protocols'

export interface FoodItem {
  name: string
  category: string
  protein: number
  carbs: number
  fat: number
  fiber: number
  kcal: number
}

// Base d'aliments de référence (legacy `const FDB=[...]`, lignes 862-959).
export const FDB: FoodItem[] = [
  { name: 'Blanc de poulet 100g', category: 'Protéines', protein: 31, carbs: 0, fat: 3, fiber: 0, kcal: 165 },
  { name: 'Blanc de poulet 150g', category: 'Protéines', protein: 47, carbs: 0, fat: 4, fiber: 0, kcal: 248 },
  { name: 'Dinde 100g', category: 'Protéines', protein: 29, carbs: 0, fat: 2, fiber: 0, kcal: 135 },
  { name: 'Saumon 100g', category: 'Protéines', protein: 25, carbs: 0, fat: 12, fiber: 0, kcal: 208 },
  { name: 'Saumon 150g', category: 'Protéines', protein: 38, carbs: 0, fat: 18, fiber: 0, kcal: 312 },
  { name: 'Thon en boîte 100g', category: 'Protéines', protein: 26, carbs: 0, fat: 1, fiber: 0, kcal: 116 },
  { name: 'Thon en boîte 1 boîte', category: 'Protéines', protein: 40, carbs: 0, fat: 2, fiber: 0, kcal: 178 },
  { name: 'Bœuf haché 5% 100g', category: 'Protéines', protein: 22, carbs: 0, fat: 5, fiber: 0, kcal: 133 },
  { name: 'Steak haché 5% 150g', category: 'Protéines', protein: 33, carbs: 0, fat: 8, fiber: 0, kcal: 200 },
  { name: 'Porc filet 100g', category: 'Protéines', protein: 22, carbs: 0, fat: 4, fiber: 0, kcal: 121 },
  { name: 'Veau 100g', category: 'Protéines', protein: 21, carbs: 0, fat: 3, fiber: 0, kcal: 110 },
  { name: 'Sardines huile 100g', category: 'Protéines', protein: 25, carbs: 0, fat: 11, fiber: 0, kcal: 208 },
  { name: 'Crevettes cuites 100g', category: 'Protéines', protein: 20, carbs: 0, fat: 2, fiber: 0, kcal: 99 },
  { name: 'Jambon blanc 2 tranches', category: 'Protéines', protein: 14, carbs: 1, fat: 2, fiber: 0, kcal: 78 },
  { name: 'Tofu ferme 100g', category: 'Protéines', protein: 11, carbs: 2, fat: 4, fiber: 1, kcal: 90 },
  { name: 'Tempeh 100g', category: 'Protéines', protein: 19, carbs: 8, fat: 11, fiber: 0, kcal: 193 },
  { name: 'Seitan 100g', category: 'Protéines', protein: 25, carbs: 4, fat: 2, fiber: 0, kcal: 149 },
  { name: 'Edamame 100g', category: 'Protéines', protein: 12, carbs: 8, fat: 5, fiber: 5, kcal: 122 },
  { name: 'Œuf entier (1)', category: 'Protéines', protein: 6, carbs: 0, fat: 5, fiber: 0, kcal: 70 },
  { name: 'Œufs entiers (2)', category: 'Protéines', protein: 12, carbs: 0, fat: 10, fiber: 0, kcal: 140 },
  { name: 'Œufs entiers (3)', category: 'Protéines', protein: 18, carbs: 0, fat: 15, fiber: 0, kcal: 210 },
  { name: "Blanc d'œuf (1)", category: 'Protéines', protein: 4, carbs: 0, fat: 0, fiber: 0, kcal: 17 },
  { name: "Blancs d'œufs (3)", category: 'Protéines', protein: 11, carbs: 0, fat: 0, fiber: 0, kcal: 51 },
  { name: 'Fromage blanc 0% 100g', category: 'Protéines', protein: 8, carbs: 4, fat: 0, fiber: 0, kcal: 48 },
  { name: 'Fromage blanc 0% 200g', category: 'Protéines', protein: 16, carbs: 8, fat: 0, fiber: 0, kcal: 96 },
  { name: 'Skyr 100g', category: 'Protéines', protein: 11, carbs: 4, fat: 0, fiber: 0, kcal: 60 },
  { name: 'Yaourt grec 0% 170g', category: 'Protéines', protein: 17, carbs: 6, fat: 0, fiber: 0, kcal: 92 },
  { name: 'Cottage cheese 100g', category: 'Protéines', protein: 11, carbs: 3, fat: 4, fiber: 0, kcal: 98 },
  { name: 'Whey protéine 30g', category: 'Protéines', protein: 23, carbs: 3, fat: 1, fiber: 0, kcal: 113 },
  { name: 'Caséine 30g', category: 'Protéines', protein: 23, carbs: 4, fat: 1, fiber: 0, kcal: 117 },
  { name: 'Barre protéinée (1)', category: 'Protéines', protein: 20, carbs: 25, fat: 7, fiber: 3, kcal: 247 },

  { name: 'Riz blanc cuit 100g', category: 'Glucides', protein: 3, carbs: 28, fat: 0, fiber: 0, kcal: 130 },
  { name: 'Riz blanc cuit 150g', category: 'Glucides', protein: 4, carbs: 42, fat: 0, fiber: 0, kcal: 195 },
  { name: 'Riz complet cuit 100g', category: 'Glucides', protein: 3, carbs: 23, fat: 1, fiber: 2, kcal: 112 },
  { name: 'Riz complet cuit 150g', category: 'Glucides', protein: 4, carbs: 34, fat: 1, fiber: 3, kcal: 168 },
  { name: 'Pâtes cuites 100g', category: 'Glucides', protein: 4, carbs: 25, fat: 1, fiber: 2, kcal: 125 },
  { name: 'Pâtes cuites 150g', category: 'Glucides', protein: 6, carbs: 37, fat: 1, fiber: 3, kcal: 188 },
  { name: "Flocons d'avoine 50g", category: 'Glucides', protein: 7, carbs: 30, fat: 4, fiber: 4, kcal: 185 },
  { name: "Flocons d'avoine 80g", category: 'Glucides', protein: 11, carbs: 48, fat: 6, fiber: 6, kcal: 296 },
  { name: 'Quinoa cuit 100g', category: 'Glucides', protein: 4, carbs: 21, fat: 2, fiber: 3, kcal: 120 },
  { name: 'Quinoa cuit 150g', category: 'Glucides', protein: 6, carbs: 32, fat: 3, fiber: 4, kcal: 180 },
  { name: 'Lentilles cuites 100g', category: 'Glucides', protein: 9, carbs: 20, fat: 0, fiber: 8, kcal: 116 },
  { name: 'Pois chiches cuits 100g', category: 'Glucides', protein: 9, carbs: 27, fat: 3, fiber: 8, kcal: 164 },
  { name: 'Haricots rouges 100g', category: 'Glucides', protein: 8, carbs: 22, fat: 1, fiber: 7, kcal: 127 },
  { name: 'Patate douce 100g', category: 'Glucides', protein: 2, carbs: 20, fat: 0, fiber: 3, kcal: 90 },
  { name: 'Patate douce 200g', category: 'Glucides', protein: 4, carbs: 40, fat: 0, fiber: 6, kcal: 180 },
  { name: 'Pomme de terre cuite 100g', category: 'Glucides', protein: 2, carbs: 18, fat: 0, fiber: 2, kcal: 80 },
  { name: 'Pain complet 1 tranche', category: 'Glucides', protein: 3, carbs: 13, fat: 1, fiber: 2, kcal: 72 },
  { name: 'Pain complet 2 tranches', category: 'Glucides', protein: 5, carbs: 26, fat: 2, fiber: 4, kcal: 144 },
  { name: 'Pain de seigle 1 tranche', category: 'Glucides', protein: 3, carbs: 15, fat: 1, fiber: 2, kcal: 80 },
  { name: 'Galette de riz (1)', category: 'Glucides', protein: 1, carbs: 8, fat: 0, fiber: 0, kcal: 35 },
  { name: 'Banane (1)', category: 'Glucides', protein: 1, carbs: 24, fat: 0, fiber: 3, kcal: 95 },
  { name: 'Pomme (1)', category: 'Glucides', protein: 0, carbs: 19, fat: 0, fiber: 3, kcal: 78 },
  { name: 'Orange (1)', category: 'Glucides', protein: 1, carbs: 15, fat: 0, fiber: 3, kcal: 62 },
  { name: 'Kiwi (1)', category: 'Glucides', protein: 1, carbs: 10, fat: 0, fiber: 2, kcal: 42 },
  { name: 'Mangue 100g', category: 'Glucides', protein: 1, carbs: 15, fat: 0, fiber: 2, kcal: 65 },
  { name: 'Fraises 100g', category: 'Glucides', protein: 1, carbs: 8, fat: 0, fiber: 2, kcal: 33 },
  { name: 'Myrtilles 100g', category: 'Glucides', protein: 1, carbs: 14, fat: 0, fiber: 2, kcal: 57 },
  { name: 'Raisins secs 30g', category: 'Glucides', protein: 1, carbs: 22, fat: 0, fiber: 1, kcal: 91 },
  { name: 'Dattes (2)', category: 'Glucides', protein: 1, carbs: 18, fat: 0, fiber: 2, kcal: 70 },
  { name: 'Miel 1 cs', category: 'Glucides', protein: 0, carbs: 17, fat: 0, fiber: 0, kcal: 65 },

  { name: "Huile d'olive 1 cs", category: 'Lipides', protein: 0, carbs: 0, fat: 14, fiber: 0, kcal: 126 },
  { name: "Huile d'olive 2 cs", category: 'Lipides', protein: 0, carbs: 0, fat: 27, fiber: 0, kcal: 252 },
  { name: 'Avocat 1/2 (75g)', category: 'Lipides', protein: 2, carbs: 2, fat: 12, fiber: 4, kcal: 121 },
  { name: 'Avocat entier (150g)', category: 'Lipides', protein: 3, carbs: 4, fat: 22, fiber: 8, kcal: 240 },
  { name: 'Amandes 30g', category: 'Lipides', protein: 6, carbs: 5, fat: 16, fiber: 4, kcal: 174 },
  { name: 'Noix 30g', category: 'Lipides', protein: 4, carbs: 4, fat: 19, fiber: 2, kcal: 196 },
  { name: 'Noix de cajou 30g', category: 'Lipides', protein: 5, carbs: 9, fat: 13, fiber: 1, kcal: 173 },
  { name: 'Beurre de cacahuète 1 cs', category: 'Lipides', protein: 8, carbs: 6, fat: 16, fiber: 1, kcal: 188 },
  { name: 'Graines de chia 15g', category: 'Lipides', protein: 3, carbs: 5, fat: 5, fiber: 5, kcal: 73 },
  { name: 'Graines de lin 15g', category: 'Lipides', protein: 3, carbs: 4, fat: 6, fiber: 5, kcal: 79 },
  { name: 'Huile de coco 1 cs', category: 'Lipides', protein: 0, carbs: 0, fat: 14, fiber: 0, kcal: 126 },

  { name: 'Épinards cuits 100g', category: 'Légumes', protein: 3, carbs: 4, fat: 0, fiber: 2, kcal: 29 },
  { name: 'Brocoli cuit 100g', category: 'Légumes', protein: 3, carbs: 7, fat: 0, fiber: 3, kcal: 35 },
  { name: 'Haricots verts 100g', category: 'Légumes', protein: 2, carbs: 7, fat: 0, fiber: 3, kcal: 35 },
  { name: 'Courgette cuite 100g', category: 'Légumes', protein: 1, carbs: 3, fat: 0, fiber: 1, kcal: 17 },
  { name: 'Carottes crues 100g', category: 'Légumes', protein: 1, carbs: 10, fat: 0, fiber: 3, kcal: 41 },
  { name: 'Tomates 100g', category: 'Légumes', protein: 1, carbs: 4, fat: 0, fiber: 1, kcal: 18 },
  { name: 'Poivron rouge 100g', category: 'Légumes', protein: 1, carbs: 6, fat: 0, fiber: 2, kcal: 31 },
  { name: 'Concombre 100g', category: 'Légumes', protein: 1, carbs: 3, fat: 0, fiber: 1, kcal: 15 },
  { name: 'Asperges cuites 100g', category: 'Légumes', protein: 2, carbs: 4, fat: 0, fiber: 2, kcal: 20 },
  { name: 'Champignons 100g', category: 'Légumes', protein: 3, carbs: 3, fat: 0, fiber: 1, kcal: 22 },
  { name: 'Ail (2 gousses)', category: 'Légumes', protein: 1, carbs: 6, fat: 0, fiber: 0, kcal: 28 },
  { name: 'Oignon 100g', category: 'Légumes', protein: 1, carbs: 9, fat: 0, fiber: 2, kcal: 40 },
  { name: 'Salade verte 100g', category: 'Légumes', protein: 1, carbs: 2, fat: 0, fiber: 2, kcal: 13 },

  { name: 'Lait demi-écrémé 200ml', category: 'Laitiers', protein: 7, carbs: 10, fat: 4, fiber: 0, kcal: 95 },
  { name: 'Yaourt nature 125g', category: 'Laitiers', protein: 5, carbs: 7, fat: 3, fiber: 0, kcal: 75 },
  { name: 'Mozzarella 30g', category: 'Laitiers', protein: 6, carbs: 0, fat: 5, fiber: 0, kcal: 72 },
  { name: 'Emmental 30g', category: 'Laitiers', protein: 8, carbs: 0, fat: 10, fiber: 0, kcal: 117 },
  { name: 'Camembert 30g', category: 'Laitiers', protein: 5, carbs: 0, fat: 7, fiber: 0, kcal: 82 },
  { name: 'Parmesan 20g', category: 'Laitiers', protein: 7, carbs: 0, fat: 6, fiber: 0, kcal: 83 },
  { name: 'Beurre 10g', category: 'Laitiers', protein: 0, carbs: 0, fat: 8, fiber: 0, kcal: 75 },
]

// Répartition macro à partir du kcal cible (legacy `calcMacros()`, lignes 1175-1185).
// Formule identique à `calculateMacros` de protocols.ts — réutilisée telle quelle.
export function calcMacros(kcal: number, weightKg: number): MacroTargets {
  return calculateMacros(kcal, weightKg)
}

export interface MealItem {
  name: string
  protein: number
  carbs: number
  fat: number
  fiber: number
  // Bookkeeping interne (legacy `_fd`/`_g`/`_base`/`_type`) — nécessaire pour les
  // passes d'ajustement fin, retiré avant de renvoyer le résultat final.
  _fd?: string
  _g?: number
  _base?: number
  _type?: 'veg' | 'fruit' | 'prot' | 'other'
}

function baseGrams(food: { name: string }): number {
  const m = food.name.match(/(\d+)g/)
  return m ? parseInt(m[1], 10) : 100
}

// legacy `scale(food,grams,step,maxG)`
export function scale(food: FoodItem | null | undefined, grams: number, step: number, maxG?: number | null): MealItem | null {
  if (!food || !grams || grams <= 0) return null
  const base = baseGrams(food)
  const cappedG = maxG ? Math.min(grams, maxG) : grams
  const rg = Math.max(step, Math.round(cappedG / step) * step)
  const r = rg / base
  return {
    name: food.name.replace(/\d+g/, `${rg}g`),
    protein: Math.round(food.protein * r),
    carbs: Math.round(food.carbs * r),
    fat: Math.round(food.fat * r),
    fiber: Math.round(food.fiber * r),
    _fd: food.name,
    _g: rg,
    _base: base,
  }
}

// legacy `solveP(food,targetP)`
export function solveP(food: FoodItem | null | undefined, targetP: number): MealItem | null {
  if (!food || !food.protein) return null
  const base = baseGrams(food)
  const n = food.name.toLowerCase()
  let maxG: number | null = 200 // viande/poisson/laitiers/tofu par défaut
  if (n.includes('whey') || n.includes('protéine')) maxG = 50
  else if (n.includes('tempeh')) maxG = 180
  else if (n.includes('oeuf') || n.includes('œuf')) maxG = null // pas de cap, géré en fixedItems
  return scale(food, (targetP / food.protein) * base, 5, maxG)
}

// legacy `solveL(food,targetL,step)`
export function solveL(food: FoodItem | null | undefined, targetL: number, step?: number): MealItem | null {
  if (!food || !food.fat) return null
  const base = baseGrams(food)
  return scale(food, (targetL / food.fat) * base, step || 5, 60)
}

// legacy `solveG_kcal(food,kcalRemaining)`
export function solveGKcal(food: FoodItem | null | undefined, kcalRemaining: number): MealItem | null {
  if (!food || kcalRemaining <= 0) return null
  const base = baseGrams(food)
  const kcalPerBase = food.protein * 4 + food.carbs * 4 + food.fat * 9
  if (!kcalPerBase) return null
  return scale(food, (kcalRemaining / kcalPerBase) * base, 25, 350)
}

// legacy `cp(food,type)`
function cp(food: FoodItem | null | undefined, type?: MealItem['_type']): MealItem | null {
  return food
    ? { name: food.name, protein: food.protein, carbs: food.carbs, fat: food.fat, fiber: food.fiber, _fd: food.name, _g: 100, _base: 100, _type: type || 'other' }
    : null
}

// legacy `buildRepas(fixedItems, protFood, glucFood, lipSources, tP, tG, tL)`.
// `findFood` correspond au `F()` de legacy (lookup FDB filtré par aversions).
export function buildRepas(
  fixedItems: (MealItem | null)[],
  protFood: FoodItem | null,
  glucFood: FoodItem | null,
  lipSources: { food: FoodItem | null; step?: number }[],
  tP: number,
  tG: number,
  tL: number,
  findFood: (name: string) => FoodItem | null,
): MealItem[] {
  const items: MealItem[] = fixedItems.filter((it): it is MealItem => Boolean(it)).map((it) => ({ ...it }))

  let sP = items.reduce((s, it) => s + (it.protein || 0), 0)
  let sG = items.reduce((s, it) => s + (it.carbs || 0), 0)
  let sL = items.reduce((s, it) => s + (it.fat || 0), 0)

  if (protFood && tP > sP + 5) {
    const need = Math.max(15, tP - sP)
    const pi = solveP(protFood, need)
    if (pi) {
      items.push(pi)
      sP += pi.protein
      sG += pi.carbs
      sL += pi.fat
    }
    const gap2 = tP - sP
    if (gap2 > 8) {
      const nm = protFood.name.toLowerCase()
      let comp: FoodItem | null = null
      if (nm.includes('skyr') || nm.includes('yaourt')) comp = findFood('Fromage blanc 0% 100g')
      else if (nm.includes('fromage blanc')) comp = findFood('Skyr 100g')
      else if (!nm.includes('whey') && !nm.includes('tofu')) comp = findFood('Whey protéine 30g')
      if (comp) {
        const ci = solveP(comp, gap2)
        if (ci) {
          items.push(ci)
          sP += ci.protein
          sG += ci.carbs
          sL += ci.fat
        }
      }
    }
  }

  if (lipSources && lipSources.length) {
    let lipGap = tL - sL
    for (const { food: lFood, step: lStep } of lipSources) {
      if (lipGap <= 3) break
      if (!lFood || !lFood.fat) continue
      const portion = solveL(lFood, Math.min(lipGap, lFood.fat * 3), lStep || 5)
      if (!portion) continue
      items.push(portion)
      sP += portion.protein
      sG += portion.carbs
      sL += portion.fat
      lipGap = tL - sL
    }
  }
  const oilGap = tL - sL
  if (oilGap >= 6) {
    const cs = Math.max(1, Math.min(4, Math.round(oilGap / 14)))
    items.push({ name: `Huile d'olive ${cs} cs`, protein: 0, carbs: 0, fat: cs * 14, fiber: 0, _type: 'other' })
    sL += cs * 14
  }

  if (glucFood) {
    const kcalCible = tP * 4 + tG * 4 + tL * 9
    const kcalDeja = Math.round(sP) * 4 + Math.round(sG) * 4 + Math.round(sL) * 9
    const kcalRest = kcalCible - kcalDeja
    if (kcalRest > 60) {
      const gi = solveGKcal(glucFood, kcalRest)
      if (gi) {
        items.push(gi)
        sP += gi.protein
        sG += gi.carbs
        sL += gi.fat
        const kcalApres = Math.round(sP) * 4 + Math.round(sG) * 4 + Math.round(sL) * 9
        const kcalGap2 = kcalCible - kcalApres
        if (kcalGap2 > 120) {
          const nm = glucFood.name.toLowerCase()
          let glucFood2: FoodItem | null = null
          if (nm.includes('riz') || nm.includes('quinoa') || nm.includes('pâtes')) glucFood2 = findFood("Flocons d'avoine 50g")
          else if (nm.includes('avoine')) glucFood2 = findFood('Pain complet 2 tranches')
          else glucFood2 = findFood('Pain complet 1 tranche')
          if (glucFood2) {
            const gi2 = solveGKcal(glucFood2, kcalGap2)
            if (gi2) items.push(gi2)
          }
        }
      }
    }
  }
  return items
}

// legacy `adjustProtein(mealIdx,delta)` — opère sur les items d'un repas déjà construit.
export function adjustProtein(items: MealItem[], delta: number, isAvoid: (name: string) => boolean): void {
  let best: MealItem | null = null
  let bestRatio = -1
  for (const it of items) {
    if (!it._fd || !it._g || !it._base) continue
    if (it._type === 'veg' || it._type === 'fruit') continue // jamais scaler légumes/fruits
    const p = it.protein || 0
    const g = (it.carbs || 0) + 0.1
    const ratio = p / g
    if (ratio > bestRatio && p > 0) {
      bestRatio = ratio
      best = it
    }
  }
  if (!best) return
  const src = FDB.find((x) => x.name === best!._fd)
  if (!src) return
  const curP = best.protein || 1
  const rawPortionG = (best._g! * (curP + delta)) / curP
  const CAP_PROT = 250 // cap protéine en grammes de portion
  const newPortionG = Math.max(5, Math.min(CAP_PROT, Math.round(rawPortionG / 5) * 5))
  const r = newPortionG / (best._base || 100)
  best.name = src.name.replace(/\d+g/, `${newPortionG}g`)
  best.protein = Math.round(src.protein * r)
  best.carbs = Math.round(src.carbs * r)
  best.fat = Math.round(src.fat * r)
  best.fiber = Math.round(src.fiber * r)
  best._g = newPortionG
  // Si cap atteint, ajouter une 2ème source protéique complémentaire
  if (newPortionG >= CAP_PROT && delta > 0) {
    const protGap = delta - (Math.round(src.protein * r) - curP)
    if (protGap > 5) {
      const nm = src.name.toLowerCase()
      let sec: FoodItem | undefined
      if (nm.includes('poulet') || nm.includes('dinde')) sec = FDB.find((x) => x.name === 'Blanc de poulet 100g') || FDB.find((x) => x.name === 'Dinde 100g')
      else if (nm.includes('saumon') || nm.includes('thon') || nm.includes('crevette')) sec = FDB.find((x) => x.name === 'Thon en boîte 100g')
      else if (nm.includes('bœuf') || nm.includes('boeuf')) sec = FDB.find((x) => x.name === 'Blanc de poulet 100g')
      else sec = FDB.find((x) => x.name === 'Whey protéine 30g')
      if (sec && !isAvoid(sec.name)) {
        const si = solveP(sec, protGap)
        if (si) items.push(si)
      }
    }
  }
}

// legacy `adjustGlucide(mealIdx,delta)`
export function adjustGlucide(items: MealItem[], delta: number, isAvoid: (name: string) => boolean): void {
  let best: MealItem | null = null
  let bestRatio = -1
  for (const it of items) {
    if (!it._fd || !it._g || !it._base) continue
    if (it._type === 'veg' || it._type === 'fruit') continue // jamais scaler légumes/fruits
    const g = it.carbs || 0
    const p = (it.protein || 0) + 0.1
    const ratio = g / p
    if (ratio > bestRatio && g > 0) {
      bestRatio = ratio
      best = it
    }
  }
  if (!best) return
  const src = FDB.find((x) => x.name === best!._fd)
  if (!src) return
  const curG = best.carbs || 1
  const rawPortionG = (best._g! * (curG + delta)) / curG
  // CAP_GLUC_PORTION = portion max en grammes d'aliment.
  const CAP_GLUC_PORTION = 250 // max 250g de portion (ex: 250g de riz cuit)
  const CAP_GLUC_MACRO = 80 // max 80g de glucides nets dans un seul item
  const glucPerG = src.carbs / baseGrams(src) // glucides par gramme d'aliment
  const capByMacro = glucPerG > 0 ? Math.floor(CAP_GLUC_MACRO / glucPerG / 25) * 25 : CAP_GLUC_PORTION
  const effectiveCap = Math.min(CAP_GLUC_PORTION, Math.max(50, capByMacro))
  const newPortionG = Math.max(25, Math.min(effectiveCap, Math.round(rawPortionG / 25) * 25))
  const r = newPortionG / (best._base || 100)
  best.name = src.name.replace(/\d+g/, `${newPortionG}g`)
  best.protein = Math.round(src.protein * r)
  best.carbs = Math.round(src.carbs * r)
  best.fat = Math.round(src.fat * r)
  best.fiber = Math.round(src.fiber * r)
  best._g = newPortionG
  // Si cap atteint, ajouter une 2ème source glucidique complémentaire
  const newGlucG = Math.round(src.carbs * r)
  const glucCapReached = newPortionG >= effectiveCap && delta > 0
  if (glucCapReached) {
    const glucGap = delta - (newGlucG - curG)
    if (glucGap > 8) {
      const nm = src.name.toLowerCase()
      let sec: FoodItem | undefined
      if (nm.includes('riz') || nm.includes('quinoa') || nm.includes('pâtes')) sec = FDB.find((x) => x.name === 'Patate douce 100g')
      else if (nm.includes('patate')) sec = FDB.find((x) => x.name === 'Riz blanc cuit 100g')
      else sec = FDB.find((x) => x.name === "Flocons d'avoine 50g")
      if (sec && !isAvoid(sec.name)) {
        const base2 = baseGrams(sec)
        const secGlucPerBase = sec.carbs // glucides pour base2 grammes
        // portion nécessaire pour couvrir glucGap, arrondie à 25g, plafonnée à 150g
        const need2Portion = Math.min(150, Math.max(25, Math.round(((glucGap / secGlucPerBase) * base2) / 25) * 25))
        const r2 = need2Portion / base2
        items.push({
          name: sec.name.replace(/\d+g/, `${need2Portion}g`),
          protein: Math.round(sec.protein * r2),
          carbs: Math.round(sec.carbs * r2),
          fat: Math.round(sec.fat * r2),
          fiber: Math.round(sec.fiber * r2),
          _fd: sec.name,
          _g: need2Portion,
          _base: base2,
          _type: 'other',
        })
      }
    }
  }
}

// legacy `adjustOil(mealIdx,dL)` — définie mais jamais appelée dans le flux
// principal de `adaptRepas()`; portée à l'identique (fonction utilitaire exposée).
export function adjustOil(items: MealItem[], deltaFat: number): void {
  const oil = items.find((it) => it.name && it.name.includes('Huile'))
  if (oil) {
    const cs = Math.max(1, Math.round((oil.fat + deltaFat) / 14))
    oil.fat = cs * 14
    oil.name = `Huile d'olive ${cs} cs`
    return
  }
  let best: MealItem | null = null
  let bestFat = 0
  for (const it of items) {
    const l = it.fat || 0
    if (it._fd && it._g && l > bestFat && !it.name.includes('Huile')) {
      bestFat = l
      best = it
    }
  }
  if (best) {
    const src = FDB.find((x) => x.name === best!._fd)
    if (!src) return
    const curL = best.fat || 1
    const newG = Math.max(5, Math.round((best._g! * (curL + deltaFat)) / curL / 5) * 5)
    const r = newG / (best._base || 100)
    best.name = src.name.replace(/\d+g/, `${newG}g`)
    best.protein = Math.round(src.protein * r)
    best.carbs = Math.round(src.carbs * r)
    best.fat = Math.round(src.fat * r)
    best.fiber = Math.round(src.fiber * r)
    best._g = newG
    return
  }
  if (deltaFat > 7) items.push({ name: "Huile d'olive 1 cs", protein: 0, carbs: 0, fat: 14, fiber: 0 })
}

export interface GeneratedMeal {
  name: string
  recipe: string
  items: { name: string; protein: number; carbs: number; fat: number; fiber: number }[]
}

export interface MealPlanResult {
  macros: MacroTargets
  meals: GeneratedMeal[]
}

export interface MealPlanInput {
  /** kcal cible du jour (déjà résolu par l'appelant : entretien / déficit / surplus / manuel) */
  targetKcal: number
  weightKg: number
  diet: string
  allergies: string[]
  aversions: string
  /** DET (kcal d'entretien) si connu — sert uniquement à détecter un contexte de déficit (legacy `isDeficit`) */
  maintenanceKcal?: number | null
  /** noms de repas existants à conserver (legacy `pn`), sinon noms par défaut */
  mealNames?: string[]
}

interface Target {
  p: number
  g: number
  l: number
}

// legacy `adaptRepas()` (lignes 1677-2093), sans les effets de bord DOM.
export function generateMealPlan(input: MealPlanInput): MealPlanResult {
  const M = calcMacros(input.targetKcal, input.weightKg)
  const TP = M.protein
  const TG = M.carbs
  const TL = M.fat

  const maintenance = input.maintenanceKcal ?? M.kcal
  const isDeficit = M.kcal <= maintenance - 250

  // Parse aversions : liste de mots-clés normalisés (split virgule/point-virgule)
  const aversKeys = (input.aversions || '')
    .toLowerCase()
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const isAvoid = (foodName: string): boolean => {
    if (!aversKeys.length) return false
    const fn = foodName.toLowerCase()
    return aversKeys.some((k) => k && fn.includes(k))
  }
  // F() filtrée : retourne null si l'aliment correspond à une aversion
  const F = (name: string): FoodItem | null => {
    const f = FDB.find((x) => x.name === name) ?? null
    return f && isAvoid(f.name) ? null : f
  }
  const build = (fixed: (MealItem | null)[], protFood: FoodItem | null, glucFood: FoodItem | null, lip: { food: FoodItem | null; step?: number }[], t: Target) =>
    buildRepas(fixed, protFood, glucFood, lip, t.p, t.g, t.l, F)

  const isVeg = ['vegan', 'vegetarian'].includes(input.diet)
  const isVegan = input.diet === 'vegan'
  const isHalal = input.diet === 'halal'
  const isPaleo = input.diet === 'paleo'
  const noEggs = isVegan || input.allergies.includes('eggs')
  const noLact = isVegan || input.allergies.includes('lactose')
  const noFish = input.allergies.includes('fish')
  const noNuts = input.allergies.includes('nuts')

  const dinGluc = isDeficit ? null : isPaleo ? F('Patate douce 100g') : M.kcal >= 2400 ? F('Riz blanc cuit 100g') : F('Patate douce 100g')
  const colGluc = M.kcal >= 2200 && !isPaleo ? F('Pain complet 1 tranche') : null

  const vRaw: Record<string, MealItem | null> = {
    broc: cp(F('Brocoli cuit 100g'), 'veg'),
    ep: cp(F('Épinards cuits 100g'), 'veg'),
    courgette: cp(F('Courgette cuite 100g'), 'veg'),
    hjv: cp(F('Haricots verts 100g'), 'veg'),
    poivron: cp(F('Poivron rouge 100g'), 'veg'),
    tomates: cp(F('Tomates 100g'), 'veg'),
    champ: cp(F('Champignons 100g'), 'veg'),
    carottes: cp(F('Carottes crues 100g'), 'veg'),
    asp: cp(F('Asperges cuites 100g'), 'veg'),
  }
  // Remplacer les légumes aversifs par un légume neutre de substitution
  const vegFallbacks = ['Courgette cuite 100g', 'Haricots verts 100g', 'Tomates 100g', 'Carottes crues 100g', 'Poivron rouge 100g']
  const vegOrFallback = (item: MealItem | null): MealItem | null => {
    if (item) return item
    for (const fn of vegFallbacks) {
      const fb = FDB.find((x) => x.name === fn)
      if (fb && !isAvoid(fb.name)) return cp(fb, 'veg')
    }
    return null
  }
  const V: Record<string, MealItem | null> = {}
  for (const k of Object.keys(vRaw)) V[k] = vegOrFallback(vRaw[k])

  const CC: Record<string, MealItem> = {
    tm: { name: 'Sauce tomate + ail + basilic', protein: 1, carbs: 5, fat: 1, fiber: 1 },
    ch: { name: 'Citron + herbes', protein: 0, carbs: 1, fat: 0, fiber: 0 },
    mu: { name: 'Moutarde + échalote', protein: 1, carbs: 2, fat: 1, fiber: 0 },
    ro: { name: 'Romarin + thym + ail', protein: 0, carbs: 1, fat: 0, fiber: 1 },
    vi: { name: 'Vinaigrette légère', protein: 0, carbs: 2, fat: 4, fiber: 0 },
    mc: { name: 'Miel 1cs + cannelle', protein: 0, carbs: 9, fat: 0, fiber: 0 },
  }

  const LIP_NUTS_CAJOU = [{ food: F('Noix de cajou 30g'), step: 5 }]
  const LIP_AVOCAT = [{ food: F('Avocat 1/2 (75g)'), step: 5 }]
  const LIP_CHIA = [{ food: F('Graines de chia 15g'), step: 5 }]
  const LIP_PDEJ_NOIX = [{ food: F('Noix 30g'), step: 5 }]
  const LIP_PDEJ_AMANDES = [{ food: F('Amandes 30g'), step: 5 }]

  type Recipe = { recipe: string; items: MealItem[] }
  type Template = (t: Target) => Recipe

  const PDEJ_RAW: (Template | null)[] = [
    !noLact && !isPaleo
      ? (t) => ({
          recipe: 'Bowl avoine skyr amandes',
          items: build([cp(F('Banane (1)'), 'fruit'), CC.mc], F('Skyr 100g'), F("Flocons d'avoine 50g"), noNuts ? LIP_CHIA : LIP_PDEJ_AMANDES, t),
        })
      : null,
    !noEggs && !noLact && !isPaleo
      ? (t) => ({
          recipe: 'Oeufs toast fromage blanc pomme',
          items: build([cp(F('Œufs entiers (3)'), 'prot'), cp(F('Pomme (1)'), 'fruit')], F('Fromage blanc 0% 100g'), F('Pain complet 2 tranches'), [], t),
        })
      : null,
    !isPaleo
      ? (t) => ({
          recipe: `Porridge whey ${noNuts ? 'chia' : 'noix'} banane`,
          items: build([cp(F('Banane (1)'), 'fruit')], F('Whey protéine 30g'), F("Flocons d'avoine 80g"), noNuts ? LIP_CHIA : LIP_PDEJ_NOIX, t),
        })
      : null,
    !isPaleo
      ? (t) => ({
          recipe: noLact ? 'Porridge avoine kiwi chia' : 'Yaourt grec avoine kiwi amandes',
          items: build(
            [cp(F('Kiwi (1)'), 'fruit')],
            noLact ? F('Fromage blanc 0% 100g') : F('Yaourt grec 0% 170g'),
            F("Flocons d'avoine 50g"),
            noNuts ? LIP_CHIA : LIP_PDEJ_AMANDES,
            t,
          ),
        })
      : null,
    !noEggs
      ? (t) => ({
          recipe: 'Oeufs avocat myrtilles',
          items: build([cp(F('Œufs entiers (3)'), 'prot'), cp(F('Myrtilles 100g'), 'fruit'), cp(F('Banane (1)'), 'fruit')], null, null, LIP_AVOCAT, t),
        })
      : null,
    isVeg
      ? (t) => ({
          recipe: 'Bowl tofu avoine amandes myrtilles',
          items: build([cp(F('Myrtilles 100g'), 'fruit'), CC.mc], F('Tofu ferme 100g'), F("Flocons d'avoine 80g"), noNuts ? LIP_CHIA : LIP_PDEJ_AMANDES, t),
        })
      : null,
  ]
  const PDEJ_ALL: Template[] = PDEJ_RAW.filter((x): x is Template => Boolean(x))
  const PDEJ: Template[] = PDEJ_ALL.length
    ? PDEJ_ALL
    : [(t) => ({ recipe: 'Bowl avoine whey banane', items: build([cp(F('Banane (1)'), 'fruit')], F('Whey protéine 30g'), F("Flocons d'avoine 80g"), LIP_CHIA, t) })]

  const DEJ_RAW: (Template | null)[] = [
    !isVeg && !noFish
      ? (t) => ({ recipe: 'Pates saumon epinards champignons', items: build([V.ep, V.champ, CC.ch], F('Saumon 100g'), F('Pâtes cuites 100g'), [], t) })
      : null,
    !isVeg && !isHalal
      ? (t) => ({
          recipe: 'Bowl quinoa boeuf poivrons chia',
          items: build([V.poivron, V.tomates, CC.tm], F('Bœuf haché 5% 100g'), F('Quinoa cuit 100g'), LIP_CHIA, t),
        })
      : null,
    !isVeg && !noFish
      ? (t) => ({
          recipe: 'Salade lentilles thon amandes',
          items: build([V.carottes, V.champ, CC.vi], F('Thon en boîte 100g'), F('Lentilles cuites 100g'), noNuts ? LIP_CHIA : LIP_PDEJ_AMANDES, t),
        })
      : null,
    isVeg
      ? (t) => ({
          recipe: 'Bowl quinoa tofu poivrons avocat',
          items: build([V.poivron, V.tomates, V.ep, CC.tm], F('Tofu ferme 100g'), F('Quinoa cuit 100g'), LIP_AVOCAT, t),
        })
      : null,
    isVeg
      ? (t) => ({ recipe: 'Dhal lentilles tempeh epinards chia', items: build([V.ep, V.tomates, CC.tm], F('Tempeh 100g'), F('Lentilles cuites 100g'), LIP_CHIA, t) })
      : null,
    !isVeg
      ? (t) => ({
          recipe: 'Riz poulet avocat brocoli',
          items: build([V.broc, V.courgette, CC.tm], F('Blanc de poulet 100g'), isPaleo ? F('Patate douce 100g') : F('Riz blanc cuit 100g'), LIP_AVOCAT, t),
        })
      : null,
    !isVeg && !noFish
      ? (t) => ({ recipe: 'Saumon asperges patate douce', items: build([V.asp, V.hjv, CC.ch], F('Saumon 100g'), F('Patate douce 100g'), [], t) })
      : null,
    !isVeg
      ? (t) => ({
          recipe: 'Poulet riz complet carottes brocoli',
          items: build([V.broc, V.carottes, CC.ro], F('Blanc de poulet 100g'), F('Riz complet cuit 100g'), noNuts ? LIP_CHIA : LIP_PDEJ_AMANDES, t),
        })
      : null,
  ]
  const DEJ_ALL: Template[] = DEJ_RAW.filter((x): x is Template => Boolean(x))
  const DEJ: Template[] = DEJ_ALL.length
    ? DEJ_ALL
    : [(t) => ({ recipe: 'Bowl quinoa tofu legumes', items: build([V.ep, V.tomates], F('Tofu ferme 100g'), F('Quinoa cuit 100g'), LIP_AVOCAT, t) })]

  const DIN_RAW: (Template | null)[] = [
    !isVeg && !noFish ? (t) => ({ recipe: 'Saumon vapeur brocoli asperges', items: build([V.broc, V.asp, CC.ch], F('Saumon 100g'), dinGluc, [], t) }) : null,
    !isVeg ? (t) => ({ recipe: 'Poulet roti courgettes avocat', items: build([V.courgette, V.poivron, CC.ro], F('Blanc de poulet 100g'), dinGluc, LIP_AVOCAT, t) }) : null,
    !isVeg
      ? (t) => ({
          recipe: 'Dinde epinards champignons noix',
          items: build([V.ep, V.champ, CC.mu], F('Dinde 100g'), dinGluc, noNuts ? LIP_CHIA : LIP_PDEJ_NOIX, t),
        })
      : null,
    !isVeg && !isHalal
      ? (t) => ({ recipe: 'Boeuf haricots verts chia', items: build([V.hjv, V.tomates, CC.tm], F('Bœuf haché 5% 100g'), dinGluc, LIP_CHIA, t) })
      : null,
    isVeg
      ? (t) => ({
          recipe: 'Tofu saute epinards quinoa avocat',
          items: build([V.ep, V.champ, CC.tm], F('Tofu ferme 100g'), isPaleo ? F('Patate douce 100g') : F('Quinoa cuit 100g'), LIP_AVOCAT, t),
        })
      : null,
    isVeg
      ? (t) => ({
          recipe: 'Tempeh brocoli patate douce noix',
          items: build([V.broc, V.poivron, CC.ro], F('Tempeh 100g'), F('Patate douce 100g'), noNuts ? LIP_CHIA : LIP_PDEJ_NOIX, t),
        })
      : null,
    !isVeg && !noFish
      ? (t) => ({
          recipe: 'Crevettes courgettes patate douce chia',
          items: build([V.courgette, V.hjv, CC.ch], F('Crevettes cuites 100g'), dinGluc, LIP_CHIA, t),
        })
      : null,
  ]
  const DIN_ALL: Template[] = DIN_RAW.filter((x): x is Template => Boolean(x))
  const DIN: Template[] = DIN_ALL.length
    ? DIN_ALL
    : [(t) => ({ recipe: 'Tofu legumes vapeur', items: build([V.ep, V.broc], F('Tofu ferme 100g'), dinGluc, LIP_AVOCAT, t) })]

  const COL_RAW: (Template | null)[] = [
    !noNuts
      ? (t) => ({
          recipe: 'Shake whey banane noix',
          items: build([cp(F('Banane (1)'), 'fruit')], F('Whey protéine 30g'), colGluc && M.kcal >= 2500 ? F('Pain complet 1 tranche') : null, LIP_PDEJ_NOIX, t),
        })
      : null,
    !noLact
      ? (t) => ({ recipe: 'Skyr pomme cajou', items: build([cp(F('Pomme (1)'), 'fruit')], F('Skyr 100g'), colGluc, noNuts ? LIP_CHIA : LIP_NUTS_CAJOU, t) })
      : null,
    !noLact
      ? (t) => ({
          recipe: 'Fromage blanc kiwi amandes',
          items: build([cp(F('Kiwi (1)'), 'fruit')], F('Fromage blanc 0% 100g'), isPaleo ? null : F('Pain complet 1 tranche'), noNuts ? LIP_CHIA : LIP_PDEJ_AMANDES, t),
        })
      : null,
    !noLact
      ? (t) => ({
          recipe: 'Yaourt grec orange amandes',
          items: build([cp(F('Orange (1)'), 'fruit')], F('Yaourt grec 0% 170g'), colGluc, noNuts ? LIP_CHIA : LIP_PDEJ_AMANDES, t),
        })
      : null,
    (t) => ({
      recipe: 'Banane beurre amande whey chia',
      items: build([cp(F('Banane (1)'), 'fruit'), cp(F('Pomme (1)'), 'fruit')], F('Whey protéine 30g'), colGluc, LIP_CHIA, t),
    }),
  ]
  const COL_ALL: Template[] = COL_RAW.filter((x): x is Template => Boolean(x))
  const COL: Template[] = COL_ALL.length
    ? COL_ALL
    : [(t) => ({ recipe: 'Banane whey chia', items: build([cp(F('Banane (1)'), 'fruit')], F('Whey protéine 30g'), null, LIP_CHIA, t) })]

  const RP = [0.22, 0.33, 0.3, 0.15] // % protéines par repas
  const RG = [0.25, 0.4, 0.25, 0.1] // % glucides par repas
  const RL = [0.2, 0.35, 0.35, 0.1] // % lipides par repas
  const seed = Math.floor(Date.now() / 3600000) % 7

  const tgt = (i: number): Target => ({ p: Math.round(TP * RP[i]), g: Math.round(TG * RG[i]), l: Math.round(TL * RL[i]) })
  const pick = <T,>(arr: T[], off: number): T => arr[(seed + off) % arr.length]

  const defaultNames = ['Petit-déjeuner', 'Déjeuner', 'Dîner', 'Collation']
  const names = input.mealNames && input.mealNames.length === 4 ? input.mealNames : defaultNames

  const r0 = pick(PDEJ, 0)(tgt(0))
  const r1 = pick(DEJ, 1)(tgt(1))
  const r2 = pick(DIN, 2)(tgt(2))
  const r3 = pick(COL, 3)(tgt(3))

  const workingMeals: { name: string; recipe: string; items: MealItem[] }[] = [
    { name: names[0] || defaultNames[0], recipe: r0.recipe, items: r0.items.filter((it) => it && it.name) },
    { name: names[1] || defaultNames[1], recipe: r1.recipe, items: r1.items.filter((it) => it && it.name) },
    { name: names[2] || defaultNames[2], recipe: r2.recipe, items: r2.items.filter((it) => it && it.name) },
    { name: names[3] || defaultNames[3], recipe: r3.recipe, items: r3.items.filter((it) => it && it.name) },
  ]

  // 2 passes d'ajustement fin protéines/glucides par repas (legacy fin d'`adaptRepas`).
  workingMeals.forEach((meal, ri) => {
    const t = tgt(ri)
    for (let pass = 0; pass < 2; pass++) {
      const items = meal.items
      const aP = items.reduce((s, x) => s + (x.protein || 0), 0)
      const aG = items.reduce((s, x) => s + (x.carbs || 0), 0)
      const aL = items.reduce((s, x) => s + (x.fat || 0), 0)
      const aK = aP * 4 + aG * 4 + aL * 9
      const tK = t.p * 4 + t.g * 4 + t.l * 9
      const dP = t.p - aP
      const dK = tK - aK
      if (Math.abs(dP) > 6) adjustProtein(items, dP > 0 ? Math.min(dP, 15) : -Math.min(-dP, 10), isAvoid)
      if (Math.abs(dK) > 60) adjustGlucide(items, Math.round(dK / 4), isAvoid)
    }
  })

  return {
    macros: M,
    meals: workingMeals.map((meal) => ({
      name: meal.name,
      recipe: meal.recipe,
      items: meal.items.map((it) => ({ name: it.name, protein: it.protein, carbs: it.carbs, fat: it.fat, fiber: it.fiber })),
    })),
  }
}

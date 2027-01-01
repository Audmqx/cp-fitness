const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export interface MergeResult<T> {
  /** Ma saisie, complétée par les parties que seul l'autre écran a changées. */
  merged: T
  /** Parties changées des deux côtés : au coach de choisir. */
  conflicts: (keyof T)[]
  /** Parties reprises de l'autre écran sans rien perdre. */
  taken: (keyof T)[]
}

/** Réunit deux saisies parties de la même version (`base`), partie par partie. */
export function mergeChanges<T extends object>(base: T, mine: T, theirs: T): MergeResult<T> {
  const merged = { ...mine }
  const conflicts: (keyof T)[] = []
  const taken: (keyof T)[] = []
  for (const key of new Set([...Object.keys(mine), ...Object.keys(theirs)]) as Set<keyof T>) {
    if (same(theirs[key], base[key]) || same(theirs[key], mine[key])) continue
    if (same(mine[key], base[key])) {
      merged[key] = theirs[key]
      taken.push(key)
    } else {
      conflicts.push(key)
    }
  }
  return { merged, conflicts, taken }
}

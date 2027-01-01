/** Âge renseigné et inférieur à 18 ans. Un âge vide ne dit rien : il est demandé à la création. */
export function isMinor(age: number | null | undefined): boolean {
  return typeof age === 'number' && age > 0 && age < 18
}

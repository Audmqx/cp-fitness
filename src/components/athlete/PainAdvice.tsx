/** Conseil calme quand une douleur est signalée en fin de séance. Ne remplace pas un avis médical. */
export function PainAdvice() {
  return (
    <div role="status" className="flex flex-col gap-1 text-sm text-muted-foreground">
      <p>Laissez de côté les exercices qui déclenchent la douleur et parlez-en à votre coach avant votre prochaine séance.</p>
      <p>Si elle est forte, dure ou s’aggrave, voyez un médecin. Si vous ne vous sentez pas bien, demandez de l’aide sans attendre.</p>
    </div>
  )
}

/** Conseil calme quand une douleur ou une gêne est signalée. Ne remplace pas un avis médical. */
export function PainAdvice() {
  return (
    <p role="status" className="text-sm text-muted-foreground">
      Laissez de côté l’exercice qui la déclenche. Si elle est forte, si elle revient ou si elle empire, consultez un médecin.
    </p>
  )
}

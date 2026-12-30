/** Rappel affiché avant la séance. */
export function StopRule() {
  return (
    <p className="text-sm text-muted-foreground">
      Douleur vive ou inhabituelle, vertige, malaise : arrêtez la séance et prévenez votre coach. Douleur dans la poitrine,
      perte de connaissance ou difficulté anormale à respirer :{' '}
      <EmergencyCall />
    </p>
  )
}

/** Conduite à tenir quand une douleur est signalée. Ne remplace pas un avis médical. */
export function PainAdvice() {
  return (
    <div role="status" className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
      <p className="font-medium">Ne forcez pas sur cette douleur</p>
      <ul className="mt-1 flex list-disc flex-col gap-1 pl-4">
        <li>Arrêtez les exercices qui la déclenchent et parlez-en à votre coach avant votre prochaine séance.</li>
        <li>Si elle est forte, s’aggrave ou dure plus de quelques jours : consultez un médecin.</li>
        <li>
          Douleur dans la poitrine, malaise ou difficulté anormale à respirer : <EmergencyCall />
        </li>
      </ul>
    </div>
  )
}

function EmergencyCall() {
  return (
    <span className="font-medium text-foreground">
      appelez le{' '}
      <a href="tel:15" className="text-primary underline underline-offset-4">
        15
      </a>{' '}
      ou le{' '}
      <a href="tel:112" className="text-primary underline underline-offset-4">
        112
      </a>
      .
    </span>
  )
}

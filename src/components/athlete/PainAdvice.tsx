/** Rappel affiché avant la séance, et sous « Douleur ou malaise ? » pendant les exercices. */
export function StopRule() {
  return (
    <div className="text-sm text-muted-foreground">
      <p>
        Douleur vive ou inhabituelle, vertige : arrêtez la séance et prévenez votre coach. Si le vertige ne passe pas vite au
        repos ou revient, consultez un médecin.
      </p>
      <p className="mt-2">
        Douleur dans la poitrine, malaise, perte de connaissance ou difficulté anormale à respirer : arrêtez tout effort et
        appelez le 15 ou le 112.
      </p>
      <EmergencyLinks />
    </div>
  )
}

/** Le même rappel, replié pour ne pas gêner la séance. */
export function StopRuleToggle() {
  return (
    <details className="rounded-lg border border-border/70 px-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Douleur ou malaise ?</summary>
      <div className="pb-4">
        <StopRule />
      </div>
    </details>
  )
}

/** Conduite à tenir quand une douleur est signalée. Ne remplace pas un avis médical. */
export function PainAdvice() {
  return (
    <div role="status" className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
      <p className="font-medium">En cas de douleur, ne forcez pas</p>
      <ul className="mt-1 flex list-disc flex-col gap-1 pl-4">
        <li>Arrêtez les exercices qui la déclenchent et parlez-en à votre coach avant votre prochaine séance.</li>
        <li>
          Si elle est forte, s’aggrave, dure plus de quelques jours, ou s’il y a un gonflement ou une perte de force : consultez
          un médecin.
        </li>
        <li>
          Douleur dans la poitrine, malaise, perte de connaissance ou difficulté anormale à respirer, même si c’est passé : ne
          reprenez pas l’effort et appelez le 15 ou le 112.
        </li>
      </ul>
      <EmergencyLinks />
    </div>
  )
}

function EmergencyLinks() {
  return (
    <div className="mt-3 flex gap-2">
      {['15', '112'].map((number) => (
        <a
          key={number}
          href={`tel:${number}`}
          className="flex h-11 flex-1 items-center justify-center rounded-lg border border-primary/50 text-sm font-medium text-primary"
        >
          Appeler le {number}
        </a>
      ))}
    </div>
  )
}

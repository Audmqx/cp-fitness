/** Règles à suivre avec un client mineur, à la création de sa fiche puis sur sa fiche. */
export function MinorRules() {
  return (
    <section className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
      <p className="font-medium">Client mineur : à respecter</p>
      <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-muted-foreground">
        <li>Avant l’invitation : accord parental signé. Avant la première séance : contrat signé par un parent et avis médical favorable, montré puis rendu.</li>
        <li>Séances en présentiel seulement, parent joignable. S’il a demandé la présence d’un adulte, pas de séance sans lui.</li>
        <li>10 minutes d’échauffement, technique avant la charge, 8 à 15 répétitions, pas de charge maximale (1RM).</li>
        <li>Ni calories, ni objectif de poids, ni complément.</li>
        <li>Douleur ou malaise : arrêter, appeler le 15 ou le 112 si besoin, prévenir le parent. Reprise après avis médical.</li>
      </ul>
    </section>
  )
}

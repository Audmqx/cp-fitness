/** Règles à suivre avec un client mineur, à la création de sa fiche puis sur sa fiche. */
export function MinorRules({ open = false }: { open?: boolean }) {
  return (
    <details open={open} className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
      <summary className="flex min-h-8 cursor-pointer items-center font-medium">Client mineur : règles à respecter (toucher pour ouvrir ou fermer)</summary>
      <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-muted-foreground">
        <li>Avant l’invitation : accord parental signé. Avant la première séance : contrat signé par un parent et avis médical favorable, montré puis rendu.</li>
        <li>Séances en présentiel seulement, parent joignable. S’il a demandé la présence d’un adulte, pas de séance sans lui.</li>
        <li>10 minutes d’échauffement, technique avant la charge, 8 à 15 répétitions, pas de charge maximale (1RM). Charge augmentée de 10 % maximum par semaine, seulement si 15 répétitions passent facilement et proprement.</li>
        <li>Santé : seulement blessures, douleurs, allergies et fatigue, si le parent et le jeune ont coché « J’accepte » sur le papier. Ne notez rien d’autre dans les commentaires. Si la fiche contient déjà un poids ou des mesures, effacez les données de santé dans le profil.</li>
        <li>Ni calories, ni objectif de poids, ni repas personnalisé, ni complément.</li>
        <li>Douleur inhabituelle : arrêter et prévenir le parent. Malaise, douleur dans la poitrine, essoufflement anormal ou choc à la tête : demander aussi une aide médicale sans attendre. Reprise après avis médical.</li>
      </ul>
    </details>
  )
}

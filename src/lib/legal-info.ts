// Informations légales affichées sur /mentions-legales et /confidentialite.
// `null` = information à fournir par Charles : elle s'affiche en surbrillance « À compléter ».
// Exception : tant que `mediator` est `null`, la section « Médiation » est masquée. Elle est obligatoire
// pour un professionnel qui vend à des particuliers : à renseigner dès l'adhésion à un médiateur.
export const LEGAL_INFO: {
  updatedAt: string
  address: string | null
  /** Obligatoire dans les mentions légales (service-public.gouv.fr, fiche F37351). Sert aussi au lien WhatsApp. */
  phone: string
  siret: string | null
  vat: string | null
  proCard: string | null
  mediator: string | null
  serverLocation: string | null
} = {
  updatedAt: '31 décembre 2026',
  address: '188 avenue de Fabron, 06200 Nice',
  phone: '06 33 57 06 15',
  siret: '105 743 223 00015',
  vat: 'non applicable (franchise en base de TVA)',
  proCard: 'n° 00626ED0598, délivrée par la préfecture des Alpes-Maritimes',
  mediator: null,
  serverLocation: 'France',
}

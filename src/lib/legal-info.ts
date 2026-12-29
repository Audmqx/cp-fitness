// Informations légales affichées sur /mentions-legales et /confidentialite.
// `null` = information à fournir par Charles : elle s'affiche en surbrillance « À compléter ».
// Exception : tant que `mediator` est `null`, la section « Médiation » est masquée. Elle est obligatoire
// pour un professionnel qui vend à des particuliers : à renseigner dès l'adhésion à un médiateur.
export const LEGAL_INFO: {
  updatedAt: string
  address: string | null
  siret: string | null
  vat: string | null
  proCard: string | null
  mediator: string | null
  serverLocation: string | null
} = {
  updatedAt: '29 décembre 2026',
  address: '188 avenue de Fabron, 06200 Nice',
  siret: '105 743 223 00015',
  vat: 'non applicable (franchise en base de TVA)',
  proCard: 'n° 00626ED0598, délivrée par la préfecture des Alpes-Maritimes',
  mediator: null,
  serverLocation: 'France',
}

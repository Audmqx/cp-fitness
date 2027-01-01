import { LEGAL_INFO } from './legal-info.ts'

// De quoi trier les demandes et préparer le bilan. Aucune question de santé : elle se pose plus tard, avec accord explicite.
export const SITUATIONS = ['je débute', 'je m’entraîne déjà, mais je stagne', 'je reprends après une pause']
export const GOALS = ['prendre du muscle', 'perdre du poids', 'me remettre en forme', 'autre chose, à vous expliquer']
export const RHYTHMS = ['1', '2', '3', '4 ou plus', 'je ne sais pas encore']
export const STARTS = ['maintenant', 'dans le mois', 'plus tard']
export const UNDECIDED = 'Je ne sais pas encore'

export interface BilanRequest {
  situation: string
  goal: string
  offer: string
  rhythm: string
  start: string
  city: string
  availability: string
}

export const EMPTY_REQUEST: BilanRequest = { situation: '', goal: '', offer: '', rhythm: '', start: '', city: '', availability: '' }

/** Message préparé pour la personne. Les lignes vides restent, pour qu'elle puisse les compléter avant l'envoi. */
export function bilanMessage(request: BilanRequest, byEmail = false): string {
  const line = (label: string, value: string) => `${label} : ${value.trim()}`.trimEnd()
  return [
    'Bonjour Charles, je souhaite réserver mon bilan offert par téléphone.',
    '',
    // Par e-mail, Charles n'a pas le numéro de la personne : il le faut pour pouvoir l'appeler.
    ...(byEmail ? ['Mon numéro de téléphone :'] : []),
    line('Ma situation', request.situation),
    line('Mon objectif', request.goal),
    line('Ce qui m’intéresse', request.offer),
    line('Séances possibles par semaine', request.rhythm),
    line('Je voudrais commencer', request.start),
    line('Ma ville', request.city),
    line('Mes disponibilités pour l’appel', request.availability),
  ].join('\n')
}

export function whatsappHref(message: string): string {
  return `https://wa.me/${LEGAL_INFO.phone.replace(/\s/g, '').replace(/^0/, '33')}?text=${encodeURIComponent(message)}`
}

export function emailHref(subject: string, message: string): string {
  return `mailto:contact@cp-coaching.fr?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message.replace(/\n/g, '\r\n'))}`
}

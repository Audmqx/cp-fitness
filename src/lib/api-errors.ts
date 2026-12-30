import axios from 'axios'

export const SERVER_ERROR = 'Le site a un souci. Réessayez dans quelques minutes.'
export const CONNECTION_ERROR = 'Connexion au serveur impossible. Vérifiez votre réseau, puis réessayez.'

/** Problème de réseau, ou réponse inattendue du serveur : ne pas accuser le réseau dans le second cas. */
export function failureMessage(error: unknown): string {
  return axios.isAxiosError(error) && error.response ? SERVER_ERROR : CONNECTION_ERROR
}

/** Message à afficher quand une connexion échoue, sans accuser le mot de passe si le problème est ailleurs. */
export function loginErrorMessage(error: unknown): string {
  const response = axios.isAxiosError(error) ? error.response : undefined
  if (response?.status === 422) return 'Identifiants incorrects.'
  if (response?.status === 429) {
    const minutes = Math.max(1, Math.ceil(Number(response.headers['retry-after'] ?? 60) / 60) || 1)
    return `Trop d’essais. Patientez ${minutes} minute${minutes > 1 ? 's' : ''}, puis réessayez.`
  }
  return failureMessage(error)
}

/** Adresse du lecteur intégré pour YouTube et Vimeo ; null : la vidéo s'ouvre sur son site. */
export function videoEmbed(link: string): string | null {
  let url: URL
  try {
    url = new URL(link)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m)\./, '')
  const parts = url.pathname.split('/').filter(Boolean)
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id = host === 'youtu.be' ? parts[0] : parts[0] === 'watch' ? url.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(parts[0]) ? parts[1] : null
    if (!id || !/^[\w-]{6,20}$/.test(id)) return null
    const start = Number.parseInt(url.searchParams.get('t') ?? url.searchParams.get('start') ?? '', 10)
    return `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${start > 0 ? `&start=${start}` : ''}`
  }
  if (host === 'vimeo.com' && /^\d+$/.test(parts[0] ?? '')) {
    // Le second morceau est la clé d'une vidéo non listée.
    return `https://player.vimeo.com/video/${parts[0]}?dnt=1${/^[\da-f]+$/.test(parts[1] ?? '') ? `&h=${parts[1]}` : ''}`
  }
  return null
}

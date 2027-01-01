import { useEffect, useLayoutEffect } from 'react'

interface PublicPage {
  title: string
  path: string
  description?: string
}

const head = {
  canonical: () => document.querySelector<HTMLLinkElement>('link[rel="canonical"]'),
  meta: (name: string) => document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`),
}

/** Page publique : fond blanc, et titre, description et adresse propres à la page. Tout est remis en place en la quittant. */
export function usePublicPage({ title, path, description }: PublicPage) {
  useLayoutEffect(() => {
    const root = document.documentElement
    const theme = head.meta('theme-color')
    root.classList.add('clair')
    if (theme) theme.content = '#ffffff'
    return () => {
      root.classList.remove('clair')
      if (theme) theme.content = '#0d1a33'
    }
  }, [])

  useEffect(() => {
    const canonical = head.canonical()
    const summary = head.meta('description')
    const previous = { title: document.title, href: canonical?.href, description: summary?.content }
    document.title = title
    if (canonical) canonical.href = `https://cp-coaching.fr${path}`
    if (summary && description) summary.content = description
    return () => {
      document.title = previous.title
      if (canonical && previous.href) canonical.href = previous.href
      if (summary && previous.description) summary.content = previous.description
    }
  }, [title, path, description])

  useEffect(() => {
    const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [])
}

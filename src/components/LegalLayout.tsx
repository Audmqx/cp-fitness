import type { ReactNode } from 'react'
import { PageHeading, SiteShell } from '@/components/site/SiteShell'
import { usePublicPage } from '@/hooks/usePublicPage'
import { LEGAL_INFO } from '@/lib/legal-info'

export function LegalLayout({ title, path, children }: { title: string; path: string; children: ReactNode }) {
  usePublicPage({ title: `${title} | CP Coaching`, path })

  return (
    <SiteShell>
      <PageHeading title={title}>
        <p className="text-base">Dernière mise à jour : {LEGAL_INFO.updatedAt}</p>
      </PageHeading>
      <div className="site-width py-12 sm:py-16">
        <div className="flex max-w-2xl flex-col gap-10">{children}</div>
      </div>
    </SiteShell>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-3 flex flex-col gap-3 text-base leading-relaxed text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  )
}

/** Affiche la valeur, ou un repère bien visible tant qu'elle n'est pas renseignée. */
export function LegalValue({ value, label }: { value: string | null; label: string }) {
  if (value) return <>{value}</>
  return <mark className="rounded bg-primary px-1.5 py-0.5 text-primary-foreground">À compléter : {label}</mark>
}

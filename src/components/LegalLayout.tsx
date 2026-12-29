import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { SiteFooter } from '@/components/SiteFooter'
import { LEGAL_INFO } from '@/lib/legal-info'

export function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    const previousTitle = document.title
    document.title = `${title} | Charles Pennone`
    window.scrollTo(0, 0)
    return () => {
      document.title = previousTitle
    }
  }, [title])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto max-w-5xl px-6 py-8 sm:px-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Charles Pennone
        </Link>
      </header>
      <main className="mx-auto max-w-5xl px-6 pt-8 pb-16 sm:px-10">
        <div className="max-w-2xl">
          <h1 className="font-serif text-4xl leading-tight font-light text-balance sm:text-5xl">{title}</h1>
          <p className="mt-4 text-sm text-muted-foreground">Dernière mise à jour : {LEGAL_INFO.updatedAt}</p>
          <div className="mt-12 flex flex-col gap-10">{children}</div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3 flex flex-col gap-3 text-base leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5">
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

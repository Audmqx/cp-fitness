import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { SiteFooter } from '@/components/SiteFooter'
import { cn } from '@/lib/utils'

const LINKS = [
  { to: '/tarifs', label: 'Tarifs' },
  // Sur téléphone, la place manque : les recettes restent accessibles en bas de page.
  { to: '/recettes', label: 'Recettes', className: 'max-sm:hidden' },
  { to: '/login', label: 'Espace client' },
]

export function SiteHeader({ overNavy }: { overNavy?: boolean }) {
  return (
    <header className="relative z-10">
      <div className="site-width flex min-h-16 items-center justify-between gap-3 py-2 sm:min-h-20">
        <Link to="/" className="flex min-h-11 items-center gap-2.5">
          <BrandMark className="size-8 sm:size-11" />
          <span className="titre text-base whitespace-nowrap sm:text-xl">CP Coaching</span>
        </Link>
        <nav aria-label="Menu" className={cn('flex gap-4 text-[15px] font-medium sm:gap-8 sm:text-base', overNavy && 'lg:text-white')}>
          {LINKS.map(({ to, label, className }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn('inline-flex min-h-11 items-center whitespace-nowrap underline-offset-8 hover:underline', isActive && 'underline decoration-primary decoration-2', className)
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}

/** Cadre de toutes les pages publiques. */
export function SiteShell({ overNavy, children }: { overNavy?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-[17px] leading-relaxed text-foreground">
      <SiteHeader overNavy={overNavy} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  )
}

/** Haut des pages simples : titre, phrase d'introduction et pente dorée. */
export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="nuit panneau bg-background">
      <div className="site-width relative py-12 sm:py-16">
        <h1 className="titre text-[clamp(2rem,5vw,3.25rem)] leading-[1.04] text-balance">{title}</h1>
        {children ? <div className="mt-4 max-w-2xl text-lg text-muted-foreground">{children}</div> : null}
      </div>
    </div>
  )
}

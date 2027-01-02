import { useLayoutEffect, type ReactNode } from 'react'
import { BrandMark } from '@/components/BrandMark'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

/** Cadre commun des écrans de connexion, d'activation et de mot de passe : la porte entre le site et les espaces. */
export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  // Une adresse inconnue s'ouvre comme une page publique : ce cadre, lui, est toujours bleu nuit.
  useLayoutEffect(() => document.documentElement.classList.remove('clair'), [])

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden bg-background px-4 py-10">
      <div aria-hidden className="absolute inset-y-0 right-[8%] -z-10 hidden w-28 -skew-x-[13deg] bg-primary lg:block" />
      <div aria-hidden className="absolute inset-y-0 right-[20%] -z-10 hidden w-10 -skew-x-[13deg] bg-secondary lg:block" />
      <div className="flex flex-col items-center gap-3 text-center">
        <BrandMark className="size-20" />
        <div>
          <p className="titre text-2xl">CP Coaching</p>
          <p className="mt-1 text-sm text-muted-foreground">Charles Pennone, coach sportif à Nice</p>
        </div>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-lg">
            <h1>{title}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  )
}

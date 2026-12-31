import type { ReactNode } from 'react'
import { BrandMark } from '@/components/BrandMark'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

/** Cadre commun des écrans de connexion, d'activation et de mot de passe. */
export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 py-10">
      <div className="flex flex-col items-center gap-3">
        <BrandMark className="size-20" />
        <span className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">Charles Pennone</span>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>{title}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  )
}

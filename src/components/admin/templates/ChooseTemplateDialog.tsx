import { useEffect, useState, type ReactNode } from 'react'
import { LimitsNote } from '@/components/admin/program/LimitsNote'
import { LoadError } from '@/components/LoadError'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { fetchTemplates } from '@/api/coachApi'
import { TemplateFilterBar } from '@/components/admin/templates/TemplateFilterBar'
import { templateSummary } from '@/components/admin/templates/template-summary'
import type { Limit } from '@/lib/limits'
import type { PlanData } from '@/lib/sessions'
import { STARTER_TEMPLATES } from '@/lib/starter-templates'
import { filterTemplates, NO_FILTER } from '@/lib/template-filters'
import { planFromTemplate, type TemplateContent } from '@/lib/templates'
import { cn } from '@/lib/utils'

interface ChooseTemplateDialogProps {
  /** Le client a déjà un programme : proposer de le garder. */
  hasProgram: boolean
  limits: Limit[]
  onClose: () => void
  onUse: (plan: PlanData, mode: 'replace' | 'append') => void
}

export function ChooseTemplateDialog({ hasProgram, limits, onClose, onUse }: ChooseTemplateDialogProps) {
  const [mine, setMine] = useState<TemplateContent[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [chosen, setChosen] = useState<TemplateContent | null>(null)
  const [filters, setFilters] = useState(NO_FILTER)

  useEffect(() => {
    let cancelled = false
    fetchTemplates()
      .then((list) => {
        if (!cancelled) setMine(list)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const use = (mode: 'replace' | 'append') => chosen && onUse(planFromTemplate(chosen), mode)

  function list(title: string, templates: TemplateContent[], tools?: ReactNode) {
    return (
      <section>
        <h3 className="mb-1 text-sm font-medium text-muted-foreground">{title}</h3>
        {tools}
        <ul className="flex flex-col gap-1">
          {templates.map((template, index) => (
            <li key={`${template.name}-${index}`}>
              <button
                type="button"
                aria-pressed={chosen === template}
                onClick={() => setChosen(template)}
                className={cn(
                  'w-full rounded-lg border px-3 py-2.5 text-left transition-colors',
                  chosen === template ? 'border-primary/50 bg-primary/10' : 'border-border/70 hover:bg-muted',
                )}
              >
                <span className="block font-medium">{template.name}</span>
                <span className="block text-xs text-muted-foreground">{templateSummary(template)}</span>
                {template.description ? <span className="mt-1 block text-sm">{template.description}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </section>
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Partir d’un modèle</DialogTitle>
          <DialogDescription>
            Séances, planning et phases se remplissent. Vous adaptez ensuite : rien n’est montré au client avant que vous publiiez. Blessure,
            maladie, grossesse ou traitement : avis d’un médecin d’abord.
          </DialogDescription>
        </DialogHeader>
        <LimitsNote compact limits={limits} />
        <div className="-mx-1 flex max-h-[50vh] flex-col gap-4 overflow-y-auto px-1">
          {failed ? (
            <LoadError
              message="Vos modèles n’ont pas pu se charger."
              onRetry={() => {
                setFailed(false)
                setAttempt((current) => current + 1)
              }}
            />
          ) : mine === null ? (
            <p className="text-muted-foreground">Chargement…</p>
          ) : mine.length > 0 ? (
            list('Mes modèles', mine)
          ) : null}
          {list(
            'Modèles proposés',
            filterTemplates(STARTER_TEMPLATES, filters),
            <TemplateFilterBar
              filters={filters}
              onChange={(next) => {
                setFilters(next)
                // Un modèle choisi puis masqué par le tri ne doit pas être appliqué.
                setChosen((current) => (current && STARTER_TEMPLATES.some((item) => item === current) && !filterTemplates(STARTER_TEMPLATES, next).some((item) => item === current) ? null : current))
              }}
            />,
          )}
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button className="h-11 w-full" disabled={!chosen} onClick={() => use('replace')}>
            {!chosen ? 'Choisissez un modèle' : hasProgram ? 'Remplacer le programme actuel' : 'Utiliser ce modèle'}
          </Button>
          {hasProgram && chosen ? (
            <Button variant="outline" className="h-11 w-full" onClick={() => use('append')}>
              Ajouter seulement ses séances à la suite
            </Button>
          ) : null}
          <Button variant="ghost" className="h-11 w-full" onClick={onClose}>
            Annuler
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

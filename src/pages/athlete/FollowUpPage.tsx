import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, Images } from 'lucide-react'
import { ExampleDay } from '@/components/athlete/ExampleDay'
import { ChartGrid } from '@/components/athlete/ChartGrid'
import { HistoryPage } from '@/pages/athlete/HistoryPage'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ClientProgramView } from '@/api/clientApi'
import { useClientProgram } from '@/hooks/useClientProgram'
import { NUTRITION_NOTICE } from '@/lib/protocols'
import { formatNumber, macroTargets, loadLines, phaseWeeks, toNumber } from '@/lib/follow-up'
import { MEASURE_GROUPS, measureLines } from '@/lib/measures'
import { positionText, programPosition } from '@/lib/program-weeks'
import { filledDays, weekDay } from '@/lib/schedule'

const VIEWS = [
  { id: 'planning', label: 'Planning', View: ScheduleView },
  { id: 'phases', label: 'Phases', View: PhasesView },
  { id: 'nutrition', label: 'Nutrition', View: NutritionView },
  { id: 'progression', label: 'Progression', View: ProgressView },
  { id: 'historique', label: 'Séances', View: HistoryPage },
]

/** Ce que le coach a préparé pour le client, en lecture seule. */
export function FollowUpPage() {
  const { program, loading } = useClientProgram()
  const [params, setParams] = useSearchParams()
  const current = VIEWS.find((view) => view.id === params.get('vue')) ?? VIEWS[0]

  return (
    <Tabs value={current.id} onValueChange={(vue) => setParams({ vue }, { replace: true })} className="gap-4 pb-4">
      <TabsList className="w-full max-w-lg justify-start overflow-x-auto overflow-y-hidden group-data-horizontal/tabs:h-[52px] max-sm:*:px-1 max-sm:*:text-[13px]">
        {VIEWS.map((view) => (
          <TabsTrigger key={view.id} value={view.id}>
            {view.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {VIEWS.map(({ id, View }) => (
        <TabsContent key={id} value={id}>
          {/* Les séances faites se lisent à part : elles s'affichent même sans programme. */}
          {id === 'historique' ? (
            <HistoryPage />
          ) : program ? (
            <View program={program} />
          ) : (
            <p className="text-sm text-muted-foreground">{loading ? 'Chargement…' : 'Votre parcours n’a pas pu être chargé. Réessayez avec du réseau.'}</p>
          )}
        </TabsContent>
      ))}
    </Tabs>
  )
}

interface ViewProps {
  program: ClientProgramView
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

/** Repère de la couleur choisie par le coach. */
function ColorBar({ color }: { color: string }) {
  return <span aria-hidden className="w-1 shrink-0 self-stretch rounded-full bg-primary" style={{ backgroundColor: color || undefined }} />
}

function ScheduleView({ program }: ViewProps) {
  const days = filledDays(program.weeklySchedule)
  if (days.length === 0) return <Empty>Votre coach n’a pas encore rempli votre planning.</Empty>

  return (
    <ul className="grid gap-2 md:grid-cols-2">
      {days.map((item, index) => (
        <li key={index}>
          <Card size="sm" className="h-full">
            <CardContent className="flex gap-3">
              <ColorBar color={item.color} />
              <div className="min-w-0 break-words">
                <p className="font-medium">{weekDay(item.day) ?? item.day}</p>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}

function PhasesView({ program }: ViewProps) {
  const phases = program.phases ?? []
  if (phases.length === 0) return <Empty>Votre coach n’a pas encore rempli les phases de votre programme.</Empty>
  const weeks = phaseWeeks(phases)
  const position = programPosition(program.startDate, phases, new Date())

  return (
    <>
      {position ? <p className="mb-3 font-medium text-primary">{positionText(position)}</p> : null}
      <ol className="flex flex-col gap-2">
        {phases.map((phase, index) => (
          <li key={index}>
            <Card>
              <CardContent className="flex gap-3">
                <ColorBar color={phase.color} />
                <div className="min-w-0 flex-1 break-words">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-base font-medium">{phase.label || `Phase ${index + 1}`}</p>
                    {phase.intensityPct ? <Badge variant="secondary">Intensité {phase.intensityPct} %</Badge> : null}
                  </div>
                  {weeks[index] ? <p className="mt-0.5 text-muted-foreground">{weeks[index]}</p> : null}
                  {phase.description ? <p className="mt-2 whitespace-pre-line">{phase.description}</p> : null}
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ol>
    </>
  )
}

function NutritionView({ program }: ViewProps) {
  const goal = program.nutrition?.exampleDay
  return (
    <div className="flex flex-col gap-8">
      {goal ? <ExampleDay goal={goal} needs={program.nutrition?.exampleDayNeeds} /> : null}
      <CoachNutrition program={program} hideEmpty={Boolean(goal)} />
    </div>
  )
}

function CoachNutrition({ program, hideEmpty }: ViewProps & { hideEmpty: boolean }) {
  const targets = macroTargets(program.nutrition?.macros)
  const meals = (program.nutrition?.meals ?? []).filter((meal) => meal.name || meal.recipe || meal.items?.length)
  const rules = (program.nutrition?.rules ?? []).filter(Boolean)
  const supplements = (program.nutrition?.supplements ?? []).filter((supplement) => supplement.name)

  if (targets.length + meals.length + rules.length + supplements.length === 0) {
    return hideEmpty ? null : <Empty>Votre coach n’a pas encore rempli votre nutrition.</Empty>
  }

  return (
    <div className="flex flex-col gap-5">
      {targets.length > 0 ? (
        <Section title="Objectifs du jour">
          <dl className="flex flex-wrap gap-2">
            {targets.map(({ label, unit, value }) => (
              <div key={label} className="flex min-w-24 flex-1 flex-col-reverse rounded-lg bg-card px-3 py-3 text-center ring-1 ring-foreground/10">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-lg font-bold whitespace-nowrap text-primary">
                  {formatNumber(value)} <span className="text-xs font-medium">{unit}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      ) : null}

      <p className="text-sm text-muted-foreground">
        {NUTRITION_NOTICE}
      </p>

      {meals.length > 0 ? (
        <Section title="Repas">
          <div className="grid items-start gap-2 md:grid-cols-2">
            {meals.map((meal, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle>{meal.name || `Repas ${index + 1}`}</CardTitle>
                  {meal.recipe ? <p className="whitespace-pre-line text-muted-foreground">{meal.recipe}</p> : null}
                </CardHeader>
                {meal.items?.length ? (
                  <CardContent>
                    <ul className="flex flex-col gap-2">
                      {meal.items.map((item, itemIndex) => (
                        <li key={itemIndex} className="border-t border-border/70 pt-2 break-words">
                          <p>{item.name}</p>
                          <p className="text-xs text-muted-foreground">{itemMacros(item)}</p>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                ) : null}
              </Card>
            ))}
          </div>
        </Section>
      ) : null}

      {rules.length > 0 ? (
        <Section title="Conseils">
          <Card>
            <CardContent>
              <ul className="flex list-disc flex-col gap-2 pl-4 marker:text-primary">
                {rules.map((rule, index) => (
                  <li key={index} className="break-words whitespace-pre-line">
                    {rule}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </Section>
      ) : null}

      {supplements.length > 0 ? (
        <Section title="Compléments">
          <div className="grid gap-2 md:grid-cols-2">
            {supplements.map((supplement, index) => (
              <Card key={index} size="sm">
                <CardContent className="break-words">
                  <p className="font-medium">{supplement.name}</p>
                  <p className="text-muted-foreground">{[supplement.dose, supplement.timing].filter(Boolean).join(' · ')}</p>
                  {supplement.note ? <p className="mt-1">{supplement.note}</p> : null}
                </CardContent>
              </Card>
            ))}
          </div>
        </Section>
      ) : null}
    </div>
  )
}

function itemMacros(item: { protein: number; carbs: number; fat: number }) {
  return [
    ['Protéines', item.protein],
    ['Glucides', item.carbs],
    ['Lipides', item.fat],
  ]
    .flatMap(([label, raw]) => {
      const value = toNumber(raw)
      return value ? [`${label} ${formatNumber(value)} g`] : []
    })
    .join(' · ')
}

function ProgressView({ program }: ViewProps) {
  const groups = [
    ...MEASURE_GROUPS.map((group) => ({ title: group.label, lines: measureLines(program.measureLog, group.id) })),
    { title: 'Charges', lines: loadLines(program.sessionLoads, program.loadProgress ?? []) },
  ].filter((group) => group.lines.length > 0)
  const needsConsent = program.measureLog === null

  return (
    <div className="flex flex-col gap-5">
      {needsConsent ? (
        <p className="text-sm text-muted-foreground">
          Votre poids, vos mensurations et vos tests s’affichent ici si vous acceptez leur utilisation dans{' '}
          <Link to="/entrainement/sante" className="text-primary underline underline-offset-4">
            Mes données de santé
          </Link>
          .
        </p>
      ) : null}
      {groups.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          Valeurs notées par votre coach, et charge la plus lourde de chacune de vos séances. Touchez une courbe pour voir une date. De petits écarts d’une fois à l’autre sont
          normaux : regardez plutôt la tendance. Une charge stable avec plus de répétitions, c’est aussi un progrès.
        </p>
      ) : needsConsent ? null : (
        <Empty>Vos courbes apparaîtront ici après les premières mesures faites avec votre coach.</Empty>
      )}
      {groups.map((group) => (
        <Section key={group.title} title={group.title}>
          <ChartGrid lines={group.lines} limit={group.title === 'Charges' ? 4 : undefined} />
        </Section>
      ))}
      {program.photosOffered ? (
        <Link
          to="/entrainement/photos"
          className="flex min-h-14 max-w-lg items-center gap-3 rounded-lg border border-border/70 px-4 py-3 text-sm transition-colors hover:border-primary/40"
        >
          <Images aria-hidden className="size-5 shrink-0 text-primary" />
          <span className="flex-1">
            <span className="block font-medium">Mes photos d’évolution</span>
            <span className="block text-muted-foreground">Facultatif, entre vous et votre coach</span>
          </span>
          <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
        </Link>
      ) : null}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  )
}

import { useState, type ReactNode } from 'react'
import { ChevronDown, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { adaptedDay, type DayNeeds } from '@/lib/meal-portions'
import { dayRecipes, WEEK_DAYS, weekDayIndex, type ClientWeek } from '@/lib/meal-week'
import { SLOTS } from '@/lib/meals'
import { cn } from '@/lib/utils'

interface WeekMenuProps {
  week: ClientWeek
  needs: DayNeeds
  /** Côté coach : calories du jour. Jamais affichées au client. */
  showTotals?: boolean
  /** Côté coach : de quoi changer un plat. Sinon, son nom. */
  renderTitle?: (day: number, slot: number) => ReactNode
}

/** Semaine type, un jour à la fois, ouverte sur aujourd'hui. */
export function WeekMenu({ week, needs, showTotals = false, renderTitle }: WeekMenuProps) {
  const [day, setDay] = useState(() => weekDayIndex(new Date()))
  const recipes = dayRecipes(week, day)
  const menu = recipes && adaptedDay(recipes, needs, week.dairy)

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Jour" className="grid grid-cols-7 gap-1">
        {WEEK_DAYS.map((name, index) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={index === day}
            onClick={() => setDay(index)}
            className={cn(
              'min-h-11 rounded-lg border text-sm font-medium transition-colors',
              index === day ? 'border-primary bg-accent text-primary' : 'border-border hover:border-primary/60',
            )}
          >
            {name.slice(0, 3)}
          </button>
        ))}
      </div>

      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-semibold">{WEEK_DAYS[day]}</span>
        {showTotals && menu ? (
          <span className="text-sm text-muted-foreground">
            environ {(Math.round(menu.total.kcal / 50) * 50).toLocaleString('fr-FR')} kcal, {Math.round(menu.total.protein / 5) * 5} g de protéines
          </span>
        ) : null}
      </p>

      {menu ? (
        <div className="grid items-start gap-2 md:grid-cols-2">
          {menu.views.map(({ title, time, ingredients, steps, allergens }, slot) => (
            <Card key={`${day}-${SLOTS[slot]}`}>
              <CardHeader>
                <p className="text-xs font-medium text-primary">{SLOTS[slot]}</p>
                {renderTitle ? renderTitle(day, slot) : <CardTitle>{title}</CardTitle>}
              </CardHeader>
              <CardContent>
                <details className="group border-t border-border/70">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
                    Quantités et recette
                    <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock aria-hidden className="size-3.5" />
                    {time}
                  </p>
                  <ul className="flex flex-col gap-1.5 text-sm">
                    {ingredients.map(({ name, quantity }) => (
                      <li key={name} className="flex justify-between gap-4">
                        <span>{name}</span>
                        <span className="shrink-0 text-right font-medium">{quantity}</span>
                      </li>
                    ))}
                  </ul>
                  <ol className="mt-4 flex list-decimal flex-col gap-2 pl-4 text-sm marker:text-primary">
                    {steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <p className="mt-4 text-sm text-muted-foreground">
                    {allergens.length > 0 ? `Allergènes repérés : ${allergens.join(', ')}.` : 'Aucun allergène repéré dans notre liste.'}{' '}
                    Lisez toujours les étiquettes.
                  </p>
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Ce jour ne peut pas s’afficher. Rechargez la page avec du réseau.</p>
      )}
    </div>
  )
}

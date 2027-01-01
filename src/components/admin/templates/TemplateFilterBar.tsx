import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { STARTER_TEMPLATES } from '@/lib/starter-templates'
import { filterOptions, filterTemplates, NO_FILTER, type TemplateFilters } from '@/lib/template-filters'

/** Radix refuse une valeur vide : « tous » la remplace dans la liste. */
const ALL = 'tous'

const FIELDS: { key: keyof TemplateFilters; label: string; all: string }[] = [
  { key: 'level', label: 'Niveau', all: 'Tous les niveaux' },
  { key: 'days', label: 'Séances par semaine', all: '2 à 5 séances' },
  { key: 'format', label: 'Format', all: 'Tous les formats' },
  { key: 'place', label: 'Lieu', all: 'Tous les lieux' },
]

interface TemplateFilterBarProps {
  filters: TemplateFilters
  onChange: (filters: TemplateFilters) => void
}

export function TemplateFilterBar({ filters, onChange }: TemplateFilterBarProps) {
  const count = filterTemplates(STARTER_TEMPLATES, filters).length
  const active = Object.values(filters).some(Boolean)

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        {FIELDS.map(({ key, label, all }) => (
          <Select key={key} value={filters[key] || ALL} onValueChange={(value) => onChange({ ...filters, [key]: value === ALL ? '' : value })}>
            <SelectTrigger aria-label={label} className="w-full min-w-0 data-[size=default]:h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{all}</SelectItem>
              {filterOptions(STARTER_TEMPLATES, filters, key).map((value) => (
                <SelectItem key={value} value={value}>
                  {key === 'days' ? `${value} séances` : value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
      </div>
      <div className="flex min-h-11 items-center justify-between gap-2">
        <p role="status" className="text-sm text-muted-foreground">
          {count} modèle{count > 1 ? 's' : ''}
        </p>
        {active ? (
          <Button type="button" variant="ghost" className="h-11" onClick={() => onChange(NO_FILTER)}>
            Tout afficher
          </Button>
        ) : null}
      </div>
    </div>
  )
}

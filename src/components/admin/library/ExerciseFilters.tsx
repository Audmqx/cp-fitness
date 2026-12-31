import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/** Radix refuse une valeur vide : « tous » la remplace dans la liste. */
const ALL = 'tous'

interface ExerciseFiltersProps {
  query: string
  onQuery: (query: string) => void
  equipment: string
  onEquipment: (equipment: string) => void
  options: string[]
}

export function ExerciseFilters({ query, onQuery, equipment, onEquipment, options }: ExerciseFiltersProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Input
        type="search"
        className="h-11 sm:flex-1"
        aria-label="Rechercher un exercice"
        placeholder="Nom, muscle ou matériel"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
      />
      {options.length > 0 || equipment !== '' ? (
        <Select value={equipment || ALL} onValueChange={(value) => onEquipment(value === ALL ? '' : value)}>
          <SelectTrigger aria-label="Filtrer par matériel" className="w-full data-[size=default]:h-11 sm:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tout le matériel</SelectItem>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </div>
  )
}

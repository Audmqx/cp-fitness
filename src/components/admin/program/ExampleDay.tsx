import { useState } from 'react'
import { Utensils } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { ProgramData } from '@/api/coachApi'
import { ALLERGENS, exampleDay, toProgramMeal, type Allergen, type MealGoal } from '@/lib/meals'
import { energyBlocker, type EnergyProfile } from '@/lib/protocols'

type Meals = ProgramData['nutrition']['meals']

interface ExampleDayProps {
  profile: EnergyProfile
  hasMeals: boolean
  onFill: (meals: Meals) => void
}

const GOALS: { id: MealGoal; label: string }[] = [
  { id: 'perte', label: 'Perte de poids' },
  { id: 'masse', label: 'Prise de masse' },
]

/** Les quantités ne dépendent pas du profil : il sert seulement à ne rien proposer quand ce serait risqué. */
function dayBlocker(profile: EnergyProfile): string | null {
  if (!profile.age) return 'Renseignez l’âge dans le profil : la journée type est réservée aux adultes.'
  if (profile.age < 18) return 'Client mineur : pas de journée type. À voir avec ses parents et un professionnel de santé.'
  if (profile.healthTags.includes('metabo') || (profile.weightKg > 0 && profile.heightCm > 0)) {
    // Le sexe ne compte pas ici.
    return energyBlocker({ ...profile, sex: profile.sex || 'Femme', weightKg: profile.weightKg || 70, heightCm: profile.heightCm || 170 })
  }
  return null
}

export function ExampleDay({ profile, hasMeals, onFill }: ExampleDayProps) {
  const [allergens, setAllergens] = useState<Allergen[]>([])
  const [meat, setMeat] = useState(false)
  const [pork, setPork] = useState(false)
  const [turn, setTurn] = useState(() => Math.floor(Math.random() * 28))
  // Les repas affichés viennent du dernier clic : les remplacer ne perd rien.
  const [proposed, setProposed] = useState(false)
  const blocker = dayBlocker(profile)

  if (blocker) return <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{blocker}</p>

  function propose(goal: MealGoal) {
    if (hasMeals && !proposed && !window.confirm('Remplacer les repas déjà notés ?')) return
    const day = exampleDay(goal, { allergens, meat, pork }, turn)
    onFill(day.map(({ slot, recipe }) => (recipe ? toProgramMeal({ slot, recipe }, goal) : { name: slot, recipe: '', items: [] })))
    setTurn(turn + 1)
    setProposed(true)
    const missing = day.filter(({ recipe }) => !recipe).map(({ slot }) => slot.toLowerCase())
    if (missing.length > 0) toast.warning(`Aucune recette ne convient pour : ${missing.join(', ')}. À écrire vous-même.`)
    else toast.success('Journée type proposée. Le client la verra si vous enregistrez.')
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed p-3">
      <fieldset>
        <legend className="mb-2 text-sm">À éviter (demandez au client, rien n’est enregistré)</legend>
        <div className="flex flex-wrap gap-x-4">
          <Choice label="Viande et poisson" checked={meat} onChange={setMeat} />
          <Choice label="Porc" checked={pork} onChange={setPork} />
          {ALLERGENS.map((allergen) => (
            <Choice
              key={allergen}
              label={allergen[0].toUpperCase() + allergen.slice(1)}
              checked={allergens.includes(allergen)}
              onChange={(checked) => setAllergens(checked ? [...allergens, allergen] : allergens.filter((item) => item !== allergen))}
            />
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        {GOALS.map(({ id, label }) => (
          <Button key={id} type="button" className="min-h-11" onClick={() => propose(id)}>
            <Utensils aria-hidden />
            {label}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Cliquez de nouveau pour une autre journée. Les quantités dépendent de l’objectif, pas du poids du client. Tout reste
        modifiable plus bas. En cas d’allergie grave, orientez le client vers son médecin.
      </p>
    </div>
  )
}

function Choice({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 accent-primary" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  )
}

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { isMinor } from '@/lib/minors'
import {
  HEALTH_TAGS,
  NAP_NEAT,
  NAP_PRO,
  NAP_SPORT,
  PROTEIN_PER_KG,
  energyBlocker,
  energyEstimates,
  hydrationLitersPerDay,
  napMultiplier,
  proteinGramsPerDay,
  type NapOption,
} from '@/lib/protocols'

const ACTIVITIES: { key: 'pro' | 'sport' | 'neat'; label: string; options: NapOption[] }[] = [
  { key: 'pro', label: 'Travail', options: NAP_PRO },
  { key: 'sport', label: 'Sport', options: NAP_SPORT },
  { key: 'neat', label: 'Reste de la journée', options: NAP_NEAT },
]

const kcal = (value: number) => value.toLocaleString('fr-FR')
const range = ([low, high]: [number, number]) => (low === high ? kcal(low) : `${kcal(low)} à ${kcal(high)}`)

/** Besoins journaliers à montrer pendant un bilan. Rien n'est enregistré ni envoyé : tout reste dans cet écran. */
export function DailyNeeds({ client, program }: { client: ClientProfile; program: ProgramData }) {
  const [healthIssue, setHealthIssue] = useState<boolean | null>(null)
  const [activity, setActivity] = useState({ pro: '', sport: '', neat: '' })
  const [proteinPerKg, setProteinPerKg] = useState(1.8)

  const profile = {
    weightKg: client.weightKg ?? 0,
    heightCm: client.heightCm ?? 0,
    age: client.age ?? 0,
    sex: client.sex ?? '',
    healthTags: program.healthAnamnesis.tags,
  }
  const notedIssue = HEALTH_TAGS.find(({ id }) => id !== 'ortho' && program.healthAnamnesis.tags.includes(id))
  const blocker =
    client.healthConsent.status !== 'granted' && !isMinor(client.age)
      ? 'Disponible après l’accord santé du client, car le poids et la taille sont nécessaires.'
      : (energyBlocker(profile) ??
        (notedIssue ? `Problème de santé noté dans le profil (${notedIssue.label}) : à voir avec un médecin ou un diététicien.` : null))

  const activityReady = activity.pro !== '' && activity.sport !== '' && activity.neat !== ''
  const estimates =
    !blocker && healthIssue === false && activityReady
      ? energyEstimates(profile, napMultiplier(activity.pro, activity.sport, activity.neat))
      : null
  const water = estimates ? hydrationLitersPerDay(profile.weightKg, activity.sport) : null

  return (
    <section className="rounded-lg border p-4" aria-labelledby="daily-needs">
      <h3 id="daily-needs" className="text-sm font-semibold">Besoins journaliers</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        À montrer et à expliquer pendant un bilan. Rien n’est enregistré ni envoyé : les réponses s’effacent en changeant d’onglet.
      </p>

      {blocker ? (
        <p className="mt-3 text-sm">{blocker}</p>
      ) : (
        <div className="mt-4 flex flex-col gap-5">
          <fieldset>
            <legend className="text-sm font-medium">
              1. Grossesse, allaitement, trouble alimentaire actuel ou passé, maladie des reins, autre maladie ou traitement ?
            </legend>
            {program.healthAnamnesis.medications.trim() ? (
              <p className="mt-1 text-sm text-muted-foreground">Traitement noté : {program.healthAnamnesis.medications}</p>
            ) : null}
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                type="button"
                className="min-h-11"
                variant={healthIssue === false ? 'default' : 'outline'}
                aria-pressed={healthIssue === false}
                onClick={() => setHealthIssue(false)}
              >
                Non, rien de tout cela
              </Button>
              <Button
                type="button"
                className="min-h-11"
                variant={healthIssue === true ? 'default' : 'outline'}
                aria-pressed={healthIssue === true}
                onClick={() => setHealthIssue(true)}
              >
                Oui, ou pas de réponse
              </Button>
            </div>
          </fieldset>

          {healthIssue === true ? (
            <p className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm" role="status">
              Aucun chiffre dans ce cas. Orientez la personne vers son médecin ou un diététicien.
            </p>
          ) : null}

          {healthIssue === false ? (
            <div>
              <p className="text-sm font-medium">2. Niveau d’activité</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {ACTIVITIES.map(({ key, label, options }) => (
                  <div key={key} className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={`needs-${key}`}>{label}</Label>
                    <Select value={activity[key]} onValueChange={(value) => setActivity((prev) => ({ ...prev, [key]: value }))}>
                      <SelectTrigger id={`needs-${key}`} className="min-h-11 w-full">
                        <SelectValue placeholder="À choisir" />
                      </SelectTrigger>
                      <SelectContent>
                        {options.map((option) => (
                          <SelectItem key={option.id} value={option.id}>
                            {option.sub ? `${option.label} (${option.sub})` : option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {estimates ? (
            <div role="status">
              <p className="text-sm font-medium">3. Estimation par jour</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Calculée pour {profile.weightKg.toLocaleString('fr-FR')} kg, {profile.heightCm} cm, {profile.age} ans (profil
                enregistré).
              </p>
              <dl className="mt-2 grid gap-2 sm:grid-cols-3">
                <Estimate label="Maintien" value={`environ ${kcal(estimates.maintenance)}`} />
                <Estimate label="Sèche (perte de poids)" value={estimates.deficit ? range(estimates.deficit) : null} />
                <Estimate label="Prise de masse" value={range(estimates.surplus)} />
              </dl>
              <p className="mt-2 text-sm">
                Marge d’au moins 10 %, soit environ {kcal(estimates.margin)} kcal en plus ou en moins sur chaque chiffre. À
                ajuster selon le poids sur 2 à 4 semaines.
              </p>
              {estimates.deficit ? null : (
                <p className="mt-2 text-sm">
                  Pas de sèche proposée : les calories passeraient trop bas, ou le poids est déjà proche du minimum conseillé.
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="needs-protein">Protéines par kg de poids</Label>
                  <Select value={String(proteinPerKg)} onValueChange={(value) => setProteinPerKg(Number(value))}>
                    <SelectTrigger id="needs-protein" className="min-h-11 w-44">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROTEIN_PER_KG.map((value) => (
                        <SelectItem key={value} value={String(value)}>
                          {value.toLocaleString('fr-FR')} g/kg
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-sm sm:pb-2">
                  Protéines : environ{' '}
                  <strong className="text-lg text-primary">
                    {proteinGramsPerDay(profile.weightKg, profile.heightCm, proteinPerKg)} g
                  </strong>{' '}
                  par jour
                </p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                1,6 g/kg suffit souvent ; 2 à 2,2 g/kg surtout en sèche avec musculation.
              </p>
              <p className="mt-3 text-sm">
                Eau : environ {water?.toLocaleString('fr-FR')} L par jour, boissons et aliments compris. À répartir selon la
                soif, la chaleur et le sport.
              </p>

              <p className="mt-4 text-sm text-muted-foreground">
                Estimation théorique pour un adulte en bonne santé, ni prescription ni régime. Pour un objectif personnel,
                consultez un diététicien ou un médecin.
              </p>
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}

function Estimate({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-lg bg-muted p-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-primary">
        {value ?? '—'} {value ? <span className="text-sm font-normal text-muted-foreground">kcal</span> : null}
      </dd>
    </div>
  )
}

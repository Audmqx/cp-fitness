import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, X } from 'lucide-react'
import { ChartGrid } from '@/components/athlete/ChartGrid'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ClientProfile, MeasureGroup, MeasureLog, MeasureMetric, ProgramData } from '@/api/coachApi'
import { formatNumber } from '@/lib/follow-up'
import {
  formatDay,
  isPossible,
  MEASURE_CATALOG,
  MEASURE_GROUPS,
  MEASURE_REFERENCES,
  measureLines,
  parseMeasure,
  previousValue,
  today,
  USUAL_MEASURES,
} from '@/lib/measures'

interface MeasuresSectionProps {
  client: ClientProfile
  program: ProgramData
  onChange: (log: MeasureLog) => void
}

const ADVICE: Record<MeasureGroup, string> = {
  body: 'Mesurez toujours pareil : même côté, même endroit, mètre non serré, même moment de la journée, même appareil. Le poids le plus récent devient celui du profil, qui sert aux calculs.',
  test: 'Avant un test : échauffement, et pas de test en cas de douleur, blessure, fièvre ou malaise. Grossesse, maladie du cœur, traitement ou essoufflement inhabituel : avis médical d’abord. Arrêtez dès que la forme se dégrade. Douleur dans la poitrine, vertige ou malaise : arrêt immédiat, et aide médicale sans attendre si c’est fort ou si cela ne passe pas vite. Pas de test de Cooper en première séance avec un débutant ou une reprise. Gardez toujours la même version du test et le même côté.',
  feeling: 'Demandez-lui une note de 1 (très mauvais) à 10 (excellent), avec ses mots, sans la corriger.',
}

const ADVICE_TITLE: Record<MeasureGroup, string> = {
  body: 'Comment bien mesurer',
  test: 'À lire avant un test : sécurité',
  feeling: 'Comment poser la question',
}

type MeasureRecord = MeasureLog['records'][number]

/** Relevés datés : la première séance sert de point de départ, chaque nouveau relevé prolonge les courbes du client. */
export function MeasuresSection({ client, program, onChange }: MeasuresSectionProps) {
  const log = program.measureLog
  const { metrics, records } = log
  // Compté depuis la fin : l'ajout d'un relevé en tête ne déplace pas les autres.
  const [opened, setOpened] = useState(0)
  const chartLog = { ...log, metrics: metrics.map((metric) => ({ ...metric, label: withStatus(metric) })) }

  /** Valeur déjà notée dans le profil, rappelée au premier relevé. */
  const profileValues: Record<string, number | null> = { weight: client.weightKg, ...program.measurements }

  function addRecord() {
    const date = today()
    const existing = records.findIndex((record) => record.date === date)
    if (existing >= 0) {
      setOpened(records.length - existing)
      return
    }
    onChange({ metrics: metrics.length > 0 ? metrics : USUAL_MEASURES, records: [{ date, values: {} }, ...records] })
    setOpened(records.length + 1)
  }

  function updateRecord(index: number, patch: Partial<MeasureRecord>) {
    onChange({ ...log, records: records.map((record, i) => (i === index ? { ...record, ...patch } : record)) })
  }

  function removeRecord(index: number) {
    const record = records[index]
    if (countValues(record) > 0 && !window.confirm(`Supprimer le relevé du ${recordTitle(record)} ?`)) return
    onChange({ ...log, records: records.filter((_, i) => i !== index) })
    setOpened(0)
  }

  function removeMetric(metric: MeasureMetric) {
    const used = records.some((record) => record.values[metric.id] != null)
    if (used && !window.confirm(`Supprimer « ${metric.label} » et toutes ses valeurs ? Pour la garder sans la montrer au client, utilisez l’œil.`)) return
    onChange({
      metrics: metrics.filter((item) => item !== metric),
      records: records.map(({ date, values }) => {
        const { [metric.id]: _removed, ...kept } = values
        return { date, values: kept }
      }),
    })
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">
        Un relevé à la première séance, puis un toutes les 4 semaines (6 à 8 pour les tests). Laissez vide ce que vous ne mesurez pas. Le client
        voit les courbes, sauf celles que vous cachez.
      </p>

      <Button onClick={addRecord} className="h-11 self-start">
        + Nouveau relevé
      </Button>

      {records.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {records.map((record, index) => {
            const position = records.length - index
            const open = opened === position
            return (
              <li key={position} className="rounded-lg border">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpened(open ? 0 : position)}
                  className="flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left text-sm"
                >
                  <span className="font-medium">Relevé du {recordTitle(record)}</span>
                  <span className="text-muted-foreground">
                    {countValues(record)} valeur{countValues(record) > 1 ? 's' : ''}
                  </span>
                </button>
                {open ? (
                  <div className="flex flex-col gap-4 border-t p-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`releve-${position}`}>Date du relevé</Label>
                        <Input
                          id={`releve-${position}`}
                          type="date"
                          max={today()}
                          className="h-11 w-44 [color-scheme:dark]"
                          value={record.date}
                          onChange={(event) => updateRecord(index, { date: event.target.value })}
                        />
                      </div>
                      <Button variant="destructive" className="h-11" onClick={() => removeRecord(index)}>
                        Supprimer le relevé
                      </Button>
                    </div>
                    {records.some((other) => other !== record && other.date !== '' && other.date === record.date) ? (
                      <p role="status" className="text-sm text-primary">
                        Un autre relevé porte déjà cette date.
                      </p>
                    ) : null}
                    {MEASURE_GROUPS.map((group) => {
                      const fields = metrics.filter((metric) => metric.group === group.id)
                      if (fields.length === 0) return null
                      return (
                        <fieldset key={group.id}>
                          <legend className="mb-2 text-sm font-semibold">{group.label}</legend>
                          {group.id === 'test' ? <p className="text-sm">Pas de test en cas de douleur ou de malaise.</p> : null}
                          <details className="mb-3 text-sm text-muted-foreground">
                            <summary className="flex min-h-11 w-fit cursor-pointer gap-2 after:content-['▾'] items-center text-primary">{ADVICE_TITLE[group.id]}</summary>
                            <p>{ADVICE[group.id]}</p>
                          </details>
                          <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3">
                            {fields.map((metric) => (
                              <MeasureField
                                key={metric.id}
                                id={`releve-${position}-${metric.id}`}
                                metric={metric}
                                value={record.values[metric.id]}
                                hint={hint(log, metric, record.date, profileValues)}
                                onChange={(value) => updateRecord(index, { values: { ...record.values, [metric.id]: value } })}
                              />
                            ))}
                          </div>
                        </fieldset>
                      )
                    })}
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}

      <details className="rounded-lg border px-4">
        <summary className="flex min-h-12 cursor-pointer justify-between gap-3 after:text-primary after:content-['▾'] items-center text-sm font-medium">Choisir ce que vous suivez</summary>
        <MetricPicker
          metrics={metrics}
          onAdd={(metric) => onChange({ ...log, metrics: [...metrics, metric] })}
          onToggle={(metric) => onChange({ ...log, metrics: metrics.map((item) => (item === metric ? { ...item, hidden: !item.hidden } : item)) })}
          onRemove={removeMetric}
        />
      </details>

      {MEASURE_GROUPS.map((group) => {
        const lines = measureLines(chartLog, group.id)
        return lines.length > 0 ? (
          <section key={group.id}>
            <h4 className="mb-2 text-sm font-semibold">{group.label}</h4>
            <ChartGrid lines={lines} />
          </section>
        ) : null
      })}
    </div>
  )
}

function withStatus(metric: MeasureMetric) {
  return metric.hidden ? `${metric.label} (cachée au client)` : metric.label
}

function countValues(record: MeasureRecord) {
  return Object.values(record.values).filter((value) => value !== null).length
}

function recordTitle(record: MeasureRecord) {
  return record.date ? formatDay(record.date) : '(date à remplir)'
}

function hint(log: MeasureLog, metric: MeasureMetric, date: string, profileValues: Record<string, number | null>) {
  const previous = previousValue(log, metric.id, date)
  if (previous) return `Avant : ${formatNumber(previous.value)} (${previous.label})`
  const fromProfile = profileValues[metric.id]
  return fromProfile != null ? `Dans le profil : ${formatNumber(fromProfile)}` : ''
}

interface MeasureFieldProps {
  id: string
  metric: MeasureMetric
  value: number | null | undefined
  hint: string
  onChange: (value: number | null) => void
}

function MeasureField({ id, metric, value, hint, onChange }: MeasureFieldProps) {
  // Un repère long a besoin de toute la largeur pour rester lisible.
  const wide = (MEASURE_REFERENCES[metric.id] ?? '').length > 60
  // Texte tel qu'il est tapé, pour accepter « 79,5 » comme « 79.5 » sur tous les téléphones.
  const [text, setText] = useState(value == null ? '' : String(value).replace('.', ','))
  const typed = parseMeasure(text, metric.unit)
  const invalid = text.trim() !== '' && (typed === null || !isPossible(metric.group, typed))

  return (
    <div className={`flex h-full flex-col justify-end gap-1.5 ${wide ? 'col-span-full' : ''}`}>
      <Label htmlFor={id} className="leading-snug">
        {withStatus(metric)}
        {metric.unit ? ` (${metric.unit})` : ''}
      </Label>
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        aria-invalid={invalid}
        className="h-11"
        aria-describedby={`${id}-aide`}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          const next = parseMeasure(event.target.value, metric.unit)
          onChange(next !== null && isPossible(metric.group, next) ? next : null)
        }}
      />
      <p id={`${id}-aide`} className={`min-h-4 text-xs ${invalid ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
        {invalid ? (metric.group === 'feeling' ? 'Pas enregistré : une note de 1 à 10' : 'Pas enregistré : écrivez un nombre, par exemple 79,5') : [hint, MEASURE_REFERENCES[metric.id]].filter(Boolean).join('. ')}
      </p>
    </div>
  )
}

interface MetricPickerProps {
  metrics: MeasureMetric[]
  onAdd: (metric: MeasureMetric) => void
  onToggle: (metric: MeasureMetric) => void
  onRemove: (metric: MeasureMetric) => void
}

function MetricPicker({ metrics, onAdd, onToggle, onRemove }: MetricPickerProps) {
  const [label, setLabel] = useState('')
  const [unit, setUnit] = useState('')
  const [group, setGroup] = useState<MeasureGroup>('body')
  const suggestions = MEASURE_CATALOG.filter((item) => !metrics.some((metric) => metric.id === item.id))

  function addCustom(event: FormEvent) {
    event.preventDefault()
    if (!label.trim()) return
    onAdd({ id: `perso-${crypto.randomUUID()}`, label: label.trim(), unit: unit.trim(), group })
    setLabel('')
    setUnit('')
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      {metrics.length > 0 ? (
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {metrics.map((metric) => (
            <li key={metric.id} className="flex items-center justify-between gap-2 border-b py-1 text-sm">
              <span className="min-w-0 break-words">
                {metric.label}
                {metric.hidden ? <span className="text-muted-foreground"> · cachée au client</span> : null}
              </span>
              <span className="flex shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label={metric.hidden ? `Montrer ${metric.label} au client` : `Cacher ${metric.label} au client`}
                  title={metric.hidden ? 'Montrer au client' : 'Cacher au client (à lui communiquer s’il demande ses données)'}
                  onClick={() => onToggle(metric)}
                >
                  {metric.hidden ? <EyeOff /> : <Eye />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label={`Supprimer ${metric.label}`}
                  title="Supprimer"
                  onClick={() => onRemove(metric)}
                >
                  <X />
                </Button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {suggestions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((metric) => (
            <Button key={metric.id} variant="outline" className="h-auto min-h-11 max-w-full shrink py-2 text-left whitespace-normal" onClick={() => onAdd(metric)}>
              + {metric.label}
            </Button>
          ))}
        </div>
      ) : null}

      <form onSubmit={addCustom} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mesure-nom">Autre (mesure, test, charge…)</Label>
          <Input id="mesure-nom" className="h-11" maxLength={120} placeholder="Ex : Tour de mollet" value={label} onChange={(event) => setLabel(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mesure-unite">Unité</Label>
          <Input id="mesure-unite" className="h-11 w-24" maxLength={30} placeholder="cm" value={unit} onChange={(event) => setUnit(event.target.value)} />
        </div>
        <Select value={group} onValueChange={(value: MeasureGroup) => setGroup(value)}>
          <SelectTrigger aria-label="Type" className="data-[size=default]:h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MEASURE_GROUPS.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" variant="outline" className="h-11">
          Ajouter
        </Button>
      </form>
    </div>
  )
}

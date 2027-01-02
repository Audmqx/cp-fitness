import { useEffect, useState } from 'react'
import { fetchSessionLoads, type ClientProfile, type ProgramData } from '@/api/coachApi'
import { HealthConsentGate } from '@/components/admin/program/HealthConsentGate'
import { MeasuresSection } from '@/components/admin/program/MeasuresSection'
import { OldValues } from '@/components/admin/program/OldValues'
import { ChartGrid } from '@/components/athlete/ChartGrid'
import { LoadError } from '@/components/LoadError'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useClientHistory } from '@/hooks/useClientHistory'
import { useToday } from '@/hooks/useToday'
import { attendanceLine, loadLines, type SessionLoad } from '@/lib/follow-up'
import { isMinor } from '@/lib/minors'
import { weekSummaries } from '@/lib/next-month'

type LoadLine = ProgramData['loadProgress'][number]

interface ProgressTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

/** Toutes les mesures et toutes les courbes du client, au même endroit. */
export function ProgressTab({ client, program, onChange }: ProgressTabProps) {
  const minor = isMinor(client.age)
  return (
    <div className="flex flex-col gap-8">
      {minor ? null : (
        <section className="flex flex-col gap-3">
          <h3 className="font-semibold">Mesures, tests et ressenti</h3>
          <HealthConsentGate consent={client.healthConsent}>
            <MeasuresSection client={client} program={program} onChange={(measureLog) => onChange({ measureLog })} />
          </HealthConsentGate>
        </section>
      )}
      <SessionCharts clientId={client.id} manual={program.loadProgress} />
      <ManualLoads lines={program.loadProgress} onChange={(loadProgress) => onChange({ loadProgress })} />
      {minor || client.healthConsent.status !== 'granted' ? null : <OldValues program={program} onChange={onChange} />}
    </div>
  )
}

/** Courbes qui se remplissent seules avec les séances enregistrées par le client. */
function SessionCharts({ clientId, manual }: { clientId: number; manual: LoadLine[] }) {
  const today = useToday()
  const { history, failed, reload } = useClientHistory(clientId)
  const [loads, setLoads] = useState<SessionLoad[] | null>(null)
  const [loadsFailed, setLoadsFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let stopped = false
    fetchSessionLoads(clientId).then(
      (lines) => {
        if (stopped) return
        setLoads(lines)
        setLoadsFailed(false)
      },
      () => !stopped && setLoadsFailed(true),
    )
    return () => {
      stopped = true
    }
  }, [clientId, attempt])

  function retry() {
    void reload()
    setAttempt((current) => current + 1)
  }

  const attendance = history ? attendanceLine(weekSummaries(history.logs, history.messages, today)) : null
  const lines = loadLines(loads ?? [], manual)

  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-semibold">Charges et régularité</h3>
      <p className="text-sm text-muted-foreground">
        Ces courbes se remplissent seules avec ses séances : la charge la plus lourde de chaque séance. Le client voit celles de ses charges. Une charge stable avec plus de répétitions, c’est aussi un progrès.
      </p>
      {failed || loadsFailed ? <LoadError message="Des courbes n’ont pas pu se charger." onRetry={retry} /> : null}
      {(history && loads) || failed || loadsFailed ? null : <p className="text-sm text-muted-foreground">Chargement des courbes…</p>}
      {loads || loadsFailed ? <ChartGrid lines={attendance && attendance.points.length > 0 ? [attendance, ...lines] : lines} limit={4} /> : null}
      {history && loads && lines.length === 0 ? (
        <p className="text-sm text-muted-foreground">Une courbe apparaît dès qu’un exercice avec une charge a été fait deux fois.</p>
      ) : null}
    </section>
  )
}

/** Pour un client qui n'enregistre pas ses séances dans l'application. */
function ManualLoads({ lines, onChange }: { lines: LoadLine[]; onChange: (lines: LoadLine[]) => void }) {
  function update(index: number, patch: Partial<LoadLine>) {
    onChange(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)))
  }

  function remove(index: number) {
    const line = lines[index]
    const filled = line.values.some((value) => value !== null)
    if (filled && !window.confirm(`Supprimer la courbe « ${line.label || 'sans nom'} » et ses valeurs ?`)) return
    onChange(lines.filter((_, i) => i !== index))
  }

  return (
    <details className="rounded-lg border px-4">
      <summary className="flex min-h-12 cursor-pointer justify-between gap-3 after:text-primary after:content-['▾'] items-center text-sm font-medium">
        Noter une charge à la main{lines.length > 0 ? ` (${lines.length})` : ''}
      </summary>
      <div className="flex flex-col gap-4 pb-4">
        <p className="text-sm text-muted-foreground">Seulement si votre client n’enregistre pas ses séances. Une case par semaine ; il voit aussi ces courbes, sauf si ses séances en donnent déjà une pour le même exercice.</p>
        {lines.map((line, index) => (
          <div key={index} className="flex flex-col gap-3 rounded-lg border p-3">
            <div className="flex items-end gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Label htmlFor={`charge-${index}`}>Exercice</Label>
                <Input id={`charge-${index}`} className="h-11" value={line.label} onChange={(event) => update(index, { label: event.target.value })} />
              </div>
              <Button variant="destructive" className="h-11" onClick={() => remove(index)}>
                Supprimer
              </Button>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              {line.values.map((value, week) => (
                <label key={week} className="flex flex-col gap-1 text-xs text-muted-foreground">
                  Sem. {week + 1}
                  <Input
                    className="h-11 w-20 text-foreground"
                    type="number"
                    value={value ?? ''}
                    onChange={(event) => update(index, { values: line.values.map((old, i) => (i === week ? (event.target.value === '' ? null : Number(event.target.value)) : old)) })}
                  />
                </label>
              ))}
              <Button variant="outline" className="h-11" onClick={() => update(index, { values: [...line.values, null] })}>
                + Semaine
              </Button>
            </div>
          </div>
        ))}
        <Button variant="outline" className="h-11 self-start" onClick={() => onChange([...lines, { label: '', values: [null], color: '' }])}>
          + Exercice
        </Button>
      </div>
    </details>
  )
}

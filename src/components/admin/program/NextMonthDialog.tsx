import { useMemo, useState } from 'react'
import { LoadError } from '@/components/LoadError'
import { LimitsNote } from '@/components/admin/program/LimitsNote'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import type { ProgramSession } from '@/api/coachApi'
import { useClientHistory } from '@/hooks/useClientHistory'
import { useToday } from '@/hooks/useToday'
import type { Limit } from '@/lib/limits'
import { applyProposals, changeText, nextMonthProposals, type Proposal } from '@/lib/next-month'

const ACTION: Record<Proposal['kind'], string> = { load: 'Charge', reps: 'Répétitions', lighter: 'Alléger', keep: 'Garder', replace: 'À remplacer' }

/** « Charge : 20 → 21 kg ». */
const proposalText = (item: Proposal) => `${ACTION[item.kind]} : ${changeText(item)}`

interface NextMonthDialogProps {
  clientId: number
  sessions: ProgramSession[]
  limits: Limit[]
  healthAllowed: boolean
  onClose: () => void
  onApply: (sessions: ProgramSession[], applied: Proposal[]) => void
}

/** Prévu et réalisé côte à côte, avec une suite proposée. Rien n'est coché d'avance : le coach décide. */
export function NextMonthDialog({ clientId, sessions, limits, healthAllowed, onClose, onApply }: NextMonthDialogProps) {
  const today = useToday()
  const { history, failed, reload } = useClientHistory(clientId)
  /** Valeur retenue par ligne cochée, modifiable. */
  const [accepted, setAccepted] = useState<Record<string, string>>({})
  const proposals = useMemo(
    () => (history ? nextMonthProposals({ sessions, logs: history.logs, messages: history.messages, healthAllowed, now: today }) : []),
    [history, sessions, healthAllowed, today],
  )
  const changes = proposals.filter((item) => item.change)
  const urgent = proposals.filter((item) => item.kind === 'replace' || (item.kind === 'lighter' && !item.change))
  const others = proposals.filter((item) => !item.change && !urgent.includes(item))
  const count = Object.keys(accepted).length
  const invalid = changes.some((item) => {
    const value = accepted[item.key]
    return value !== undefined && !(item.change?.load !== undefined ? /^\d+([.,]\d+)?$/ : /\S/).test(value.trim())
  })

  function handleClose() {
    if (count === 0 || window.confirm(`Abandonner ${count > 1 ? `vos ${count} choix` : 'votre choix'} ?`)) onClose()
  }

  function toggle(item: Proposal, value: string) {
    setAccepted(({ [item.key]: before, ...rest }) => (before === undefined ? { ...rest, [item.key]: value } : rest))
  }

  function handleApply() {
    const chosen = changes
      .filter((item) => accepted[item.key] !== undefined)
      .map((item) => ({ ...item, change: item.change?.load !== undefined ? { load: accepted[item.key].trim() } : { reps: accepted[item.key].trim() } }))
    onApply(applyProposals(sessions, chosen), chosen)
  }

  const details = (item: Proposal) => (
    <>
      <p className="font-medium">
        {item.exercise} <span className="font-normal text-muted-foreground">({item.sessionLabel})</span>
      </p>
      <p className="text-muted-foreground">Prévu : {item.planned || 'rien de chiffré'}</p>
      {item.done.map((text, index) => (
        <p key={index} className="text-muted-foreground">
          {index === 0 ? 'Dernière fois' : 'Avant'} : {text}
        </p>
      ))}
    </>
  )

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : handleClose())}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Préparer la suite</DialogTitle>
          <DialogDescription>Cochez ce que vous retenez, sans tout augmenter la même semaine. Vérifiez d’abord la technique et l’effort avec votre client, et prenez la charge disponible la plus proche.</DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto pr-1 text-sm *:shrink-0">
          <LimitsNote compact limits={limits} />
          {failed ? <LoadError message="Les séances n’ont pas pu se charger." onRetry={() => void reload()} /> : null}
          {!history && !failed ? <p className="text-muted-foreground">Chargement…</p> : null}
          {urgent.map((item) => (
            <div key={item.key} className="rounded-lg border border-destructive/60 p-3">
              {details(item)}
              <p className="mt-1 font-medium">{item.reason}</p>
              {item.kind === 'replace' ? <p className="text-muted-foreground">Le bouton « Remplacer » est sur la ligne de l’exercice, dans la séance.</p> : null}
            </div>
          ))}
          {history && changes.length + urgent.length === 0 ? <p>Aucun changement à proposer pour l’instant.</p> : null}
          {changes.map((item) => {
            const field = item.change?.load !== undefined ? 'load' : 'reps'
            const proposed = item.change?.[field] ?? ''
            const value = accepted[item.key]
            return (
              <div key={item.key} className="rounded-lg border p-3">
                {details(item)}
                <p className="mt-1">{item.reason}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="flex min-h-11 items-center gap-3 font-medium text-primary">
                    <Checkbox className="size-5" checked={value !== undefined} onCheckedChange={() => toggle(item, proposed)} />
                    {proposalText(item)}
                  </label>
                  {value !== undefined ? (
                    <Input
                      aria-label={`${field === 'load' ? 'Charge' : 'Répétitions'} pour ${item.exercise}`}
                      className="h-11 w-24"
                      inputMode={field === 'load' ? 'decimal' : undefined}
                      value={value}
                      onChange={(event) => setAccepted((current) => ({ ...current, [item.key]: event.target.value }))}
                    />
                  ) : null}
                </div>
              </div>
            )
          })}
          {others.length > 0 ? (
            <details open={changes.length + urgent.length === 0} className="rounded-lg border px-3">
              <summary className="flex min-h-11 cursor-pointer items-center font-medium">Sans changement proposé ({others.length})</summary>
              <ul className="flex flex-col gap-3 pb-3">
                {others.map((item) => (
                  <li key={item.key}>
                    {details(item)}
                    <p>{item.reason}</p>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={handleClose}>
            Annuler
          </Button>
          <Button className="h-11" disabled={count === 0 || invalid} onClick={handleApply}>
            {count === 0 ? 'Cochez au moins une ligne' : `Appliquer ${count} changement${count > 1 ? 's' : ''}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

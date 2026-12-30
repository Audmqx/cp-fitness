import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { fetchClient, fetchClients, type ClientSummary, type ProgramData, type ProgramSession } from '@/api/coachApi'
import { normalizeProgram } from '@/lib/program-defaults'

export interface CopyRequest {
  sessions: ProgramSession[]
  keepPersonal: boolean
  /** Programme source, seulement si les phases et le planning doivent aussi être repris. */
  planFrom: ProgramData | null
}

interface CopySessionsDialogProps {
  clientId: number
  onClose: () => void
  onCopy: (request: CopyRequest) => void
}

export function CopySessionsDialog({ clientId, onClose, onCopy }: CopySessionsDialogProps) {
  const [clients, setClients] = useState<ClientSummary[] | null>(null)
  const [sourceId, setSourceId] = useState('')
  const [source, setSource] = useState<ProgramData | null>(null)
  const [selected, setSelected] = useState<number[]>([])
  const [keepPersonal, setKeepPersonal] = useState(false)
  const [copyPlan, setCopyPlan] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetchClients()
      .then((list) => {
        if (!cancelled) setClients(list.filter((client) => client.id !== clientId))
      })
      .catch(() => {
        if (!cancelled) setError('Impossible de charger vos clients.')
      })
    return () => {
      cancelled = true
    }
  }, [clientId])

  useEffect(() => {
    if (!sourceId) return
    let cancelled = false
    fetchClient(Number(sourceId))
      .then((data) => {
        if (cancelled) return
        const program = normalizeProgram(data.program)
        setSource(program)
        setSelected(program.sessions.map((_, index) => index))
      })
      .catch(() => {
        if (!cancelled) setError('Impossible de charger ce programme.')
      })
    return () => {
      cancelled = true
    }
  }, [sourceId])

  function chooseClient(id: string) {
    setError('')
    setSource(null)
    setSelected([])
    setSourceId(id)
  }

  function toggle(index: number) {
    setSelected((prev) => (prev.includes(index) ? prev.filter((item) => item !== index) : [...prev, index]))
  }

  const canCopy = source !== null && (selected.length > 0 || copyPlan)

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Copier depuis un autre client</DialogTitle>
          <DialogDescription>Les séances choisies s’ajoutent à la suite de celles de ce client.</DialogDescription>
        </DialogHeader>

        {clients?.length === 0 ? (
          <p className="text-muted-foreground">Vous n’avez pas encore d’autre client.</p>
        ) : (
          <Select value={sourceId} onValueChange={chooseClient} disabled={!clients}>
            <SelectTrigger className="w-full" aria-label="Client à copier">
              <SelectValue placeholder="Choisir un client" />
            </SelectTrigger>
            <SelectContent>
              {clients?.map((client) => (
                <SelectItem key={client.id} value={String(client.id)}>
                  {client.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {error ? <p className="text-destructive">{error}</p> : null}
        {sourceId && !source && !error ? <p className="text-muted-foreground">Chargement…</p> : null}

        {source ? (
          <>
            {source.sessions.length === 0 ? (
              <p className="text-muted-foreground">Ce client n’a aucune séance.</p>
            ) : (
              <ul className="flex max-h-[35vh] flex-col gap-1 overflow-y-auto">
                {source.sessions.map((session, index) => (
                  <li key={session.id}>
                    <Label className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                      <Checkbox checked={selected.includes(index)} onCheckedChange={() => toggle(index)} />
                      <span>{session.label || session.id}</span>
                    </Label>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-col gap-3 border-t pt-3">
              <Label className="flex items-start gap-3 leading-snug">
                <Checkbox checked={keepPersonal} onCheckedChange={(value) => setKeepPersonal(value === true)} />
                <span>Garder aussi les charges et les notes d’exercice</span>
              </Label>
              <Label className="flex items-start gap-3 leading-snug">
                <Checkbox checked={copyPlan} onCheckedChange={(value) => setCopyPlan(value === true)} />
                <span>Reprendre aussi les phases et le planning (remplace ceux de ce client)</span>
              </Label>
              <p className="text-xs text-muted-foreground">
                Relisez les textes copiés avant d’enregistrer : ils peuvent parler de l’autre client.
              </p>
            </div>
          </>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button
            disabled={!canCopy}
            onClick={() => {
              if (!source) return
              onCopy({
                sessions: source.sessions.filter((_, index) => selected.includes(index)),
                keepPersonal,
                planFrom: copyPlan ? source : null,
              })
            }}
          >
            Copier
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

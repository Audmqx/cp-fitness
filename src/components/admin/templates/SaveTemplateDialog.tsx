import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createTemplate } from '@/api/coachApi'
import { hasExercise, type LibraryExercise } from '@/lib/library'
import type { PlanData } from '@/lib/sessions'
import { exerciseCode, templateFromPlan } from '@/lib/templates'

interface SaveTemplateDialogProps {
  plan: PlanData
  library: LibraryExercise[]
  onClose: () => void
}

/** Textes libres qui partiraient dans le modèle : le coach les relit avant. */
function freeTexts(plan: PlanData): string[] {
  return [
    ...plan.sessions.flatMap((session) => [session.subtitle, ...session.blocks.flatMap((block) => (block.isText ? (block.lines ?? []) : []))]),
    ...plan.phases.map((phase) => phase.description),
    ...plan.weeklySchedule.map((item) => item.description),
  ]
    .map((text) => (text ?? '').trim())
    .filter((text, index, list) => text !== '' && list.indexOf(text) === index)
}

export function SaveTemplateDialog({ plan, library, onClose }: SaveTemplateDialogProps) {
  const [name, setName] = useState('')
  const [keepTexts, setKeepTexts] = useState(false)
  const [saving, setSaving] = useState(false)
  const texts = freeTexts(plan)
  const titles = [
    ...plan.sessions.flatMap((session) => [session.label, ...session.blocks.filter((block) => keepTexts || !block.isText).map((block) => block.title)]),
    ...plan.phases.map((phase) => phase.label),
    // Un nom écrit à la main peut contenir une précision sur le client.
    ...plan.sessions.flatMap((session) => session.blocks.flatMap((block) => (block.isText ? [] : (block.rows ?? []).map((row) => row.exercise)))).filter((name) => !hasExercise(library, exerciseCode(name).name)),
  ].filter((text, index, list) => (text ?? '').trim() !== '' && list.indexOf(text) === index)

  async function save() {
    setSaving(true)
    try {
      await createTemplate({ name: name.trim(), description: '', level: '', ...templateFromPlan(plan, library, { keepTexts }) })
      toast.success('Modèle enregistré. Il est dans Bibliothèque, Modèles.')
      onClose()
    } catch {
      toast.error('Le modèle n’a pas été enregistré. Réessayez.')
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Garder ce programme comme modèle</DialogTitle>
          <DialogDescription>Les charges et les notes personnelles sont retirées. Le programme du client ne change pas.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="template-name">Nom du modèle</Label>
          <Input id="template-name" className="h-11" maxLength={120} placeholder="Ex. : salle, prise de muscle, 4 jours" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <p className="text-sm">
          Ces titres seront gardés, vérifiez qu’ils ne parlent pas du client : <span className="text-muted-foreground">{titles.join(', ') || 'aucun'}</span>
        </p>
        {texts.length > 0 ? (
          <Label className="flex items-start gap-3 leading-snug">
            <Checkbox checked={keepTexts} onCheckedChange={(value) => setKeepTexts(value === true)} />
            <span>Garder aussi les textes libres (consignes, descriptions)</span>
          </Label>
        ) : null}
        {keepTexts ? (
          <div className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
            <p className="font-medium">Relisez : rien sur ce client ne doit rester.</p>
            <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-5">
              {texts.map((text) => (
                <li key={text} className="break-words">{text}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            Annuler
          </Button>
          <Button className="h-11" disabled={!name.trim() || saving} onClick={() => void save()}>
            {saving ? 'Enregistrement…' : 'Enregistrer le modèle'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

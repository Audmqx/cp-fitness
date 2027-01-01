import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PhasesTab } from '@/components/admin/program/PhasesTab'
import { ScheduleTab } from '@/components/admin/program/ScheduleTab'
import { SessionsTab } from '@/components/admin/program/SessionsTab'
import { SaveConflictDialog } from '@/components/admin/SaveConflictDialog'
import { LoadError } from '@/components/LoadError'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { fetchTemplates, savedElsewhere, updateTemplate } from '@/api/coachApi'
import { useSaveConflict } from '@/hooks/useSaveConflict'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { mergeChanges } from '@/lib/merge-changes'
import { withTexts } from '@/lib/sessions'
import type { ProgramTemplate, TemplateContent } from '@/lib/templates'

const LABELS: Record<keyof TemplateContent, string> = {
  name: 'Nom',
  description: 'Description',
  level: 'Niveau',
  sessions: 'Séances',
  phases: 'Phases',
  weeklySchedule: 'Planning',
}

/** Version enregistrée, à part : elle change à chaque enregistrement sans être une saisie. */
function contentOf({ name, description, level, sessions, phases, weeklySchedule }: ProgramTemplate): TemplateContent {
  return { name, description: description ?? '', level: level ?? '', sessions: withTexts(sessions), phases, weeklySchedule }
}

export function TemplateEditorPage() {
  const id = Number(useParams<{ id: string }>().id)
  const [template, setTemplate] = useState<TemplateContent | null>(null)
  const [saved, setSaved] = useState<TemplateContent | null>(null)
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'missing'>('loading')
  const [saving, setSaving] = useState(false)
  const { conflict, resolve, cancel } = useSaveConflict<TemplateContent>()

  const dirty = useMemo(() => JSON.stringify(template) !== JSON.stringify(saved), [template, saved])
  useUnsavedChanges(dirty)

  const load = useCallback(async () => {
    setState('loading')
    try {
      const found = (await fetchTemplates()).find((item) => item.id === id)
      if (!found) {
        setState('missing')
        return
      }
      setTemplate(contentOf(found))
      setSaved(contentOf(found))
      setRevision(found.revision)
      setState('ready')
    } catch {
      setState('failed')
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  function change(patch: Partial<TemplateContent>) {
    setTemplate((current) => current && { ...current, ...patch })
  }

  async function save() {
    if (!template || !saved) return
    setSaving(true)
    try {
      const result = await updateTemplate({ ...template, id, revision })
      const next = contentOf(result)
      setSaved(next)
      setRevision(result.revision)
      // Garder ce qui a été tapé pendant l'enregistrement.
      setTemplate((current) => (current === template ? next : current))
      toast.success('Modèle enregistré.')
    } catch (error) {
      const other = savedElsewhere<ProgramTemplate>(error)
      if (!other) {
        toast.error('Le modèle n’a pas été enregistré. Votre saisie est toujours là, réessayez.')
        return
      }
      resolve({
        base: saved,
        mine: template,
        theirs: contentOf(other),
        labels: LABELS,
        rebase: (next, latest) => {
          // Garder ce qui a été tapé pendant l'enregistrement.
          setTemplate((current) => (current ? mergeChanges(template, current, next).merged : next))
          setSaved(latest)
          setRevision(other.revision)
        },
      })
    } finally {
      setSaving(false)
    }
  }

  if (state === 'loading') return <p className="text-muted-foreground">Chargement…</p>
  if (state === 'failed') return <LoadError message="Ce modèle n’a pas pu se charger." onRetry={() => void load()} />
  if (state === 'missing' || !template) return <p>Ce modèle n’existe plus. <Link className="text-primary underline underline-offset-4" to="/admin/library/modeles">Revenir aux modèles</Link></p>

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="min-w-0">
          <Link to="/admin/library/modeles" className="inline-block py-1 text-sm text-primary">
            Tous les modèles
          </Link>
          <h1 className="truncate text-xl font-semibold">{template.name || 'Modèle sans nom'}</h1>
        </div>
        <div className="flex items-center gap-3">
          {dirty ? <span role="status" className="text-xs text-primary">Non enregistré</span> : null}
          <Button className="h-11" disabled={saving || !dirty || !template.name.trim()} onClick={() => void save()}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </div>
      </div>

      {conflict ? <SaveConflictDialog parts={conflict.parts} onKeepMine={conflict.keepMine} onTakeOther={conflict.takeOther} onClose={cancel} /> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="template-title">Nom</Label>
          <Input id="template-title" className="h-11" maxLength={120} value={template.name} onChange={(event) => change({ name: event.target.value })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="template-level">Niveau</Label>
          <Input id="template-level" className="h-11" maxLength={60} placeholder="Ex. : Débutant" value={template.level} onChange={(event) => change({ level: event.target.value })} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="template-description">Pour qui, avec quel matériel</Label>
          <Textarea id="template-description" maxLength={2000} value={template.description} onChange={(event) => change({ description: event.target.value })} />
        </div>
      </div>

      <Tabs defaultValue="sessions">
        <TabsList>
          <TabsTrigger value="sessions">Séances</TabsTrigger>
          <TabsTrigger value="schedule">Planning</TabsTrigger>
          <TabsTrigger value="phases">Phases</TabsTrigger>
        </TabsList>
        <TabsContent value="sessions">
          <SessionsTab program={template} onChange={change} />
        </TabsContent>
        <TabsContent value="schedule">
          <ScheduleTab program={template} onChange={change} />
        </TabsContent>
        <TabsContent value="phases">
          <PhasesTab program={template} onChange={change} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

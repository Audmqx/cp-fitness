import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { LibraryNav } from '@/components/admin/library/LibraryNav'
import { templateSummary } from '@/components/admin/templates/template-summary'
import { LoadError } from '@/components/LoadError'
import { Button } from '@/components/ui/button'
import { createTemplate, deleteTemplate, fetchTemplates } from '@/api/coachApi'
import { STARTER_TEMPLATES } from '@/lib/starter-templates'
import { planFromTemplate, type ProgramTemplate, type TemplateContent } from '@/lib/templates'

const EMPTY: TemplateContent = { name: 'Nouveau modèle', description: '', level: '', sessions: [], phases: [], weeklySchedule: [] }

export function TemplatesPage() {
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<ProgramTemplate[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setTemplates(await fetchTemplates())
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function create(content: TemplateContent) {
    setCreating(true)
    try {
      const { id } = await createTemplate({ ...content, ...planFromTemplate(content) })
      navigate(`/admin/library/modeles/${id}`)
    } catch {
      toast.error('Le modèle n’a pas été créé. Réessayez.')
      setCreating(false)
    }
  }

  async function remove(template: ProgramTemplate) {
    if (!window.confirm(`Supprimer le modèle « ${template.name} » ? Les programmes de vos clients ne changent pas.`)) return
    try {
      await deleteTemplate(template.id)
      setTemplates((current) => current?.filter((item) => item.id !== template.id) ?? null)
    } catch {
      toast.error('Le modèle n’a pas été supprimé. Réessayez.')
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <LibraryNav />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Modèles de programmes</h1>
        <Button variant="outline" className="h-11" disabled={creating} onClick={() => void create(EMPTY)}>
          + Modèle vide
        </Button>
      </div>
      <p className="max-w-prose text-sm text-muted-foreground">
        Un modèle se remplit dans la fiche d’un client avec « Partir d’un modèle », onglet Séances. Modifier un modèle ne change pas les programmes déjà créés.
      </p>

      {failed ? (
        <LoadError message="Vos modèles n’ont pas pu se charger." onRetry={() => void load()} />
      ) : templates === null ? (
        <p className="text-muted-foreground">Chargement…</p>
      ) : (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Mes modèles</h2>
          {templates.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun pour l’instant. Ajoutez un modèle proposé ci-dessous, puis adaptez-le à votre façon de coacher.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {templates.map((template) => (
                <li key={template.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium break-words">{template.name}</p>
                    <p className="text-sm text-muted-foreground">{templateSummary(template)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button asChild className="h-11">
                      <Link to={`/admin/library/modeles/${template.id}`}>Modifier</Link>
                    </Button>
                    <Button variant="destructive" className="h-11" aria-label={`Supprimer ${template.name}`} onClick={() => void remove(template)}>
                      Supprimer
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Modèles proposés</h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          Points de départ pour un adulte en bonne santé, sans charge. À relire et à adapter avant de les donner à un client.
        </p>
        <ul className="grid gap-2 lg:grid-cols-2">
          {STARTER_TEMPLATES.map((template) => (
            <li key={template.name} className="flex flex-col gap-3 rounded-lg border p-3">
              <div className="flex-1">
                <p className="font-medium">{template.name}</p>
                <p className="text-sm text-muted-foreground">{templateSummary(template)}</p>
                <p className="mt-1 text-sm">{template.description}</p>
                <details className="mt-1 text-sm">
                  <summary className="w-fit cursor-pointer py-2 font-medium text-primary">Voir les séances</summary>
                  <ul className="flex flex-col gap-2">
                    {template.sessions.map((session) => (
                      <li key={session.id}>
                        <p className="font-medium">{session.label}</p>
                        <p className="text-muted-foreground">
                          {session.blocks.flatMap((block) => block.rows ?? []).map((row) => `${row.exercise} (${row.sets} × ${row.reps})`).join(', ')}
                        </p>
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
              <Button variant="outline" className="h-11 self-start" disabled={creating} aria-label={`Ajouter ${template.name} à mes modèles`} onClick={() => void create(template)}>
                Ajouter à mes modèles
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

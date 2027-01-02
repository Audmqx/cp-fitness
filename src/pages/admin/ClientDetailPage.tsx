import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronDown, Ellipsis } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  deleteClient,
  discardDraft,
  eraseHealthData,
  fetchClient,
  resendInvite,
  savedElsewhere,
  saveProgram,
  updateClient,
  type ClientFile,
  type ClientProfile,
  type ClientVersion,
  type ProgramData,
} from '@/api/coachApi'
import { MinorRules } from '@/components/admin/MinorRules'
import { SaveConflictDialog } from '@/components/admin/SaveConflictDialog'
import { LoadError } from '@/components/LoadError'
import { isMinor } from '@/lib/minors'
import { ShowMealsDialog } from '@/components/admin/program/ShowMealsDialog'
import { showsNewMeals, unchangedMeals, withMeals } from '@/lib/meals-visibility'
import { BilanTab } from '@/components/admin/program/BilanTab'
import { NutritionTab } from '@/components/admin/program/NutritionTab'
import { OverviewTab } from '@/components/admin/program/OverviewTab'
import { StartDateField } from '@/components/admin/program/StartDateField'
import { PhasesTab } from '@/components/admin/program/PhasesTab'
import { PhotosTab } from '@/components/admin/program/PhotosTab'
import { ProfileTab } from '@/components/admin/program/ProfileTab'
import { ProgressTab } from '@/components/admin/program/ProgressTab'
import { ScheduleTab } from '@/components/admin/program/ScheduleTab'
import { SessionsTab } from '@/components/admin/program/SessionsTab'
import { MessagesTab } from '@/components/admin/program/MessagesTab'
import { WorkoutHistoryTab } from '@/components/admin/program/WorkoutHistoryTab'
import { useSaveConflict } from '@/hooks/useSaveConflict'
import { discardUnsavedChanges, useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { programLimits } from '@/lib/limits'
import { cn } from '@/lib/utils'
import { mergeChanges } from '@/lib/merge-changes'
import { normalizeProgram } from '@/lib/program-defaults'

/** Délai entre deux vérifications de l'accord santé, tant que le client n'a pas répondu. */
const CONSENT_CHECK_MS = 10_000

const VISIBLE = ['startDate', 'sessions', 'phases', 'weeklySchedule', 'nutrition'] as const

const PART_LABELS: Partial<Record<keyof ProgramData, string>> = {
  objectives: 'Objectifs',
  healthAnamnesis: 'Santé',
  nutritionAnamnesis: 'Nutrition',
  painPoints: 'Douleurs',
  postureProtocol: 'Bilan',
  physicalTests: 'Anciennes valeurs',
  startDate: 'Date de début',
  phases: 'Phases',
  weeklySchedule: 'Planning',
  sessions: 'Séances',
  nutrition: 'Nutrition',
  weeklyTracking: 'Notes de semaine',
  loadProgress: 'Progression',
  measureLog: 'Progression',
  measurements: 'Mensurations',
  wellbeing: 'Anciennes valeurs',
  monthlyMetrics: 'Anciennes valeurs',
}

/** Partie du programme que voit le client, pour savoir si quelque chose change pour lui. */
const visiblePart = (program: ProgramData) => JSON.stringify(VISIBLE.map((key) => program[key]))

/** Quatre rubriques au lieu de treize onglets côte à côte. */
function tabGroups(minor: boolean) {
  const only = (shown: boolean, id: string, label: string) => (shown ? [{ id, label }] : [])
  return [
    { label: 'Aperçu', tabs: [{ id: 'overview', label: 'Aperçu' }] },
    {
      label: 'Programme',
      tabs: [
        { id: 'sessions', label: 'Séances' },
        { id: 'schedule', label: 'Planning' },
        { id: 'phases', label: 'Phases' },
        { id: 'nutrition', label: 'Nutrition' },
      ],
    },
    {
      label: 'Suivi',
      tabs: [
        ...only(!minor, 'messages', 'Échanges'),
        { id: 'history', label: 'Historique' },
        { id: 'progress', label: 'Progression' },
        ...only(!minor, 'photos', 'Photos'),
      ],
    },
    {
      label: 'Profil et bilan',
      tabs: [
        { id: 'profile', label: 'Profil' },
        { id: 'bilan', label: minor ? 'Douleurs' : 'Bilan de départ' },
      ],
    },
  ]
}

/** Anciens onglets, pour les adresses gardées en favori. */
const MOVED_TABS: Record<string, string> = { tracking: 'history', monthly: 'progress', physical: 'progress', posture: 'bilan', onerm: 'sessions' }

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const clientId = Number(id)
  const navigate = useNavigate()
  const [client, setClient] = useState<ClientProfile | null>(null)
  const [program, setProgram] = useState<ProgramData | null>(null)
  const [savedProgram, setSavedProgram] = useState<ProgramData | null>(null)
  const [revision, setRevision] = useState(0)
  const [clientVersion, setClientVersion] = useState<ClientVersion | null>(null)
  const [failed, setFailed] = useState(false)
  const { conflict, resolve, cancel } = useSaveConflict<ProgramData>()
  const [profileDirty, setProfileDirty] = useState(false)
  const saveProfile = useRef<() => Promise<boolean>>(null)
  const [replyDirty, setReplyDirty] = useState(false)
  const [params, setParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [askMeals, setAskMeals] = useState(false)

  const programDirty = useMemo(
    () => JSON.stringify(program) !== JSON.stringify(savedProgram),
    [program, savedProgram],
  )
  useUnsavedChanges(programDirty || profileDirty || replyDirty)

  // Ce que voit le client en ce moment.
  const shownProgram = useMemo(
    () => (savedProgram && clientVersion ? normalizeProgram({ ...savedProgram, ...clientVersion }) : savedProgram),
    [savedProgram, clientVersion],
  )
  const clientWouldSee = useMemo(
    () => program !== null && shownProgram !== null && visiblePart(program) !== visiblePart(shownProgram),
    [program, shownProgram],
  )
  const canPublish = clientWouldSee || clientVersion !== null
  // Un poids ou une note en plus n'envoie pas au client un programme encore en brouillon.
  const keepsDraft =
    clientVersion !== null &&
    (programDirty ? program !== null && savedProgram !== null && visiblePart(program) === visiblePart(savedProgram) : profileDirty)

  /** Affiche la fiche telle que le serveur vient de l'envoyer. */
  const showFile = useCallback((file: ClientFile) => {
    const loaded = normalizeProgram(file.program)
    setClient(file.client)
    setProgram(loaded)
    setSavedProgram(loaded)
    setRevision(file.revision)
    setClientVersion(file.clientVersion)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setFailed(false)
    try {
      showFile(await fetchClient(clientId))
    } catch (error) {
      setFailed((error as { response?: { status?: number } }).response?.status !== 404)
    } finally {
      setLoading(false)
    }
  }, [clientId, showFile])

  useEffect(() => {
    load()
  }, [load])

  // Pendant l'appel du bilan, le coach attend la réponse du client : l'afficher seule, sans toucher à sa saisie.
  const consentStatus = client?.healthConsent.status
  useEffect(() => {
    if (consentStatus !== 'pending') return
    let stopped = false
    const timer = window.setInterval(() => {
      if (document.hidden) return
      fetchClient(clientId)
        .then(({ client: fresh }) => {
          if (stopped || fresh.healthConsent.status === 'pending') return
          const { healthConsent } = fresh
          const granted = healthConsent.status === 'granted'
          setClient((current) =>
            current ? { ...current, healthConsent, ...(granted ? {} : { heightCm: null, weightKg: null }) } : current,
          )
          if (granted) toast.success('Le client a donné son accord santé : vous pouvez remplir ces informations.')
          else toast.warning('Le client a refusé : aucune information de santé ne peut être notée.')
        })
        .catch(() => undefined)
    }, CONSENT_CHECK_MS)
    return () => {
      stopped = true
      window.clearInterval(timer)
    }
  }, [clientId, consentStatus])

  function handleProgramChange(patch: Partial<ProgramData>) {
    setProgram((prev) => (prev ? { ...prev, ...patch } : prev))
  }

  /** Dit la vérité si le client a retiré son accord pendant que sa fiche était ouverte. */
  function notifySaved(message: string, healthConsent: ClientProfile['healthConsent']) {
    if (client?.healthConsent.status === 'granted' && healthConsent.status !== 'granted') {
      toast.warning('Le client n’a plus d’accord santé : les données de santé n’ont pas été enregistrées. Le reste l’est.', {
        duration: 12000,
      })
    } else {
      toast.success(message)
    }
  }

  /** Un seul bouton pour toute la fiche : le profil d'abord, s'il a changé. */
  async function savedProfile() {
    if (!profileDirty) return true
    setSaving(true)
    const saved = (await saveProfile.current?.()) ?? false
    setSaving(false)
    return saved
  }

  async function handleDraftClick() {
    if (await savedProfile()) await handleSaveProgram({ showMeals: true, draft: true })
  }

  async function handleSaveClick() {
    const onlyProfile = profileDirty && !programDirty
    const draft = keepsDraft
    // Un second appui sur le même bouton, juste après un enregistrement, ne doit pas publier par surprise.
    if (!programDirty && !profileDirty && !window.confirm('Publier le brouillon ? Le client verra cette version.')) return
    if (!(await savedProfile()) || onlyProfile) return
    if (draft) {
      void handleSaveProgram({ showMeals: true, draft, quiet: true })
      return
    }
    if (program && showsNewMeals(program, shownProgram)) setAskMeals(true)
    else void handleSaveProgram({ showMeals: true, draft: false })
  }

  async function handleSaveProgram({ showMeals, draft, quiet = false }: { showMeals: boolean; draft: boolean; quiet?: boolean }) {
    if (!program || !savedProgram) return
    setAskMeals(false)
    setSaving(true)
    try {
      let result = await saveProgram(
        clientId,
        showMeals ? program : withMeals(program, unchangedMeals(program, shownProgram)),
        { revision, draft },
      )
      // Repas pas montrés : gardés en brouillon, pour ne pas dépendre de cette page ouverte.
      const meals = showMeals ? null : await saveProgram(clientId, program, { revision: result.revision, draft: true }).catch(() => null)
      result = meals ?? result
      const { program: data, healthConsent, weightKg } = result
      setRevision(result.revision)
      setClientVersion(result.clientVersion)
      const saved = normalizeProgram(data)
      setSavedProgram(saved)
      // Garder ce qui a été tapé pendant l'enregistrement.
      // Les repas non montrés restent à l'écran, comme modification non enregistrée.
      const shown = showMeals || meals ? saved : withMeals(saved, program.nutrition.meals)
      setProgram((current) => (current === program ? shown : current))
      // Un refus efface aussi le poids et la taille du profil.
      const erased = healthConsent.status === 'refused' ? { heightCm: null, weightKg: null } : {}
      setClient((current) => (current ? { ...current, healthConsent, weightKg, ...erased } : current))
      const done = quiet
        ? 'Enregistré. Le brouillon du programme attend toujours.'
        : draft
        ? 'Brouillon gardé. Le client voit toujours l’ancienne version de son programme.'
        : canPublish
          ? 'Publié : le client voit cette version.'
          : 'Programme enregistré.'
      notifySaved(showMeals ? done : 'Publié, sans les repas nouveaux ou modifiés : le client ne les voit pas.', healthConsent)
    } catch (error) {
      const other = savedElsewhere<ClientFile>(error)
      if (!other) {
        toast.error('Le programme et les mesures n’ont pas été enregistrés. Votre saisie est toujours là, réessayez.')
        return
      }
      resolve({
        base: savedProgram,
        mine: program,
        theirs: normalizeProgram(other.program),
        labels: PART_LABELS,
        rebase: (next, latest) => {
          setClient(other.client)
          // Garder ce qui a été tapé pendant l'enregistrement.
          setProgram((current) => (current ? mergeChanges(program, current, next).merged : next))
          setSavedProgram(latest)
          setRevision(other.revision)
          setClientVersion(other.clientVersion)
        },
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleDiscardDraft() {
    if (!window.confirm('Revenir à la version que voit le client ? Vos changements dans les séances, le planning, les phases et la nutrition seront effacés.')) return
    try {
      const typed = program
      const file = await discardDraft(clientId, revision)
      showFile(file)
      // Bilan, santé et mesures pas encore enregistrés ne font pas partie du brouillon : les garder à l'écran.
      if (typed) setProgram((current) => current && { ...typed, ...Object.fromEntries(VISIBLE.map((key) => [key, current[key]])) })
      toast.success('Brouillon effacé. Vous voyez la même version que le client.')
    } catch (error) {
      toast.error(
        savedElsewhere(error)
          ? 'Ce brouillon a changé sur un autre écran. Rechargez la page avant de l’effacer.'
          : 'Le brouillon n’a pas été effacé. Réessayez.',
      )
    }
  }

  async function handleSaveClient(payload: Partial<ClientProfile>, message = 'Profil enregistré.') {
    const updated = await updateClient(clientId, payload)
    setClient(updated)
    notifySaved(message, updated.healthConsent)
    return updated
  }

  async function handleResendInvite() {
    try {
      const { inviteLink, emailSent } = await resendInvite(clientId)
      navigator.clipboard.writeText(inviteLink)
      if (emailSent) {
        toast.success('Invitation renvoyée par email, lien également copié dans le presse-papiers.')
      } else if (client?.email) {
        toast.error("L'email n'a pas pu être envoyé — lien copié dans le presse-papiers, à partager manuellement.")
      } else {
        toast.success('Invitation renvoyée, lien copié dans le presse-papiers.')
      }
    } catch {
      toast.error("Échec du renvoi de l'invitation.")
    }
  }

  async function handleEraseHealthData() {
    const confirmed = window.confirm(
      'Effacer définitivement les données de santé de ce client (antécédents, posture, douleurs, allergies, poids, taille, mensurations, mesures et tests de l’onglet Progression, anciennes valeurs, fatigue), ses photos d’évolution, vos échanges écrits et les commentaires et notes de ses séances ? Les modifications non enregistrées du programme seront aussi perdues.',
    )
    if (!confirmed) return
    try {
      showFile(await eraseHealthData(clientId))
      toast.success('Données de santé effacées.')
    } catch {
      toast.error("Échec de l'effacement.")
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Supprimer définitivement ${client?.name ?? 'ce client'} ?`)) return
    try {
      await deleteClient(clientId)
      toast.success('Client supprimé.')
      discardUnsavedChanges()
      navigate('/admin')
    } catch {
      toast.error('Échec de la suppression.')
    }
  }

  if (loading) return <p className="text-muted-foreground">Chargement...</p>
  if (failed) return <LoadError message="Cette fiche n’a pas pu se charger." onRetry={() => void load()} />
  if (!client || !program) return <p className="text-muted-foreground">Client introuvable.</p>

  const minor = isMinor(client.age)
  const groups = tabGroups(minor)
  const asked = params.get('onglet') ?? ''
  const wanted = MOVED_TABS[asked] ?? asked
  const tab = groups.some((group) => group.tabs.some(({ id }) => id === wanted)) ? wanted : 'overview'
  const currentGroup = groups.find((group) => group.tabs.some(({ id }) => id === tab)) ?? groups[0]
  const openTab = (next: string) => setParams({ onglet: next }, { replace: true })

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="min-w-0 flex-1 basis-40">
          <h1 className="truncate titre text-xl">{client.name}</h1>
          {programDirty || profileDirty ? (
            <p role="status" className="text-sm text-primary">
              Modifications non enregistrées
            </p>
          ) : (
            <p className="truncate text-sm text-muted-foreground">{client.email ?? 'Pas encore activé'}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-11 min-w-11 sm:h-9" aria-label="Autres actions sur ce client">
                <Ellipsis className="sm:hidden" />
                <span className="hidden sm:inline">Autres</span>
                <ChevronDown className="hidden sm:block" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto">
              <DropdownMenuItem className="min-h-11" onSelect={() => void handleResendInvite()}>
                Renvoyer l’invitation
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" variant="destructive" onSelect={() => void handleDelete()}>
                Supprimer ce client
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {canPublish && !keepsDraft ? (
            <Button
              variant="outline"
              size="sm"
              className="h-11 sm:h-9"
              disabled={saving || !programDirty}
              onClick={() => void handleDraftClick()}
            >
              Garder en brouillon
            </Button>
          ) : null}
          <Button size="sm" className="h-11 sm:h-9" onClick={() => void handleSaveClick()} disabled={saving || !(programDirty || profileDirty || canPublish)}>
            {saving ? 'Enregistrement…' : canPublish && !keepsDraft && (programDirty || !profileDirty) ? 'Publier au client' : 'Enregistrer'}
          </Button>
        </div>
      </div>

      {clientVersion ? (
        <p role="status" className="flex flex-wrap items-center gap-x-3 rounded-lg border border-primary/40 bg-accent px-3 pt-2 text-sm sm:pt-0">
          Brouillon : le client voit encore l’ancienne version.
          <Button variant="link" className="h-11 px-0 sm:h-8" onClick={() => void handleDiscardDraft()}>
            Revenir à sa version
          </Button>
        </p>
      ) : null}

      {conflict ? <SaveConflictDialog parts={conflict.parts} onKeepMine={conflict.keepMine} onTakeOther={conflict.takeOther} onClose={cancel} /> : null}

      {askMeals ? (
        <ShowMealsDialog onClose={() => setAskMeals(false)} onSave={(showMeals) => void handleSaveProgram({ showMeals, draft: false })} />
      ) : null}

      {minor ? <MinorRules /> : null}

      <Tabs value={tab} onValueChange={openTab}>
        <nav aria-label="Parties de la fiche" className="flex gap-1 overflow-x-auto border-b">
          {groups.map((group) => (
            <button
              key={group.label}
              type="button"
              aria-current={group === currentGroup ? 'true' : undefined}
              onClick={() => openTab(group.tabs[0].id)}
              className={cn(
                'min-h-11 shrink-0 border-b-2 px-3 text-sm font-medium',
                group === currentGroup ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {group.label}
            </button>
          ))}
        </nav>
        {currentGroup.tabs.length > 1 ? (
          <TabsList className="w-full max-w-full justify-start overflow-x-auto overflow-y-hidden group-data-horizontal/tabs:h-[52px] sm:w-fit">
            {currentGroup.tabs.map(({ id, label }) => (
              <TabsTrigger key={id} value={id} className="px-2 sm:px-3">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        ) : null}
        <TabsContent value="overview">
          <OverviewTab client={client} program={program} shownProgram={shownProgram ?? program} minor={minor} onOpen={openTab} />
        </TabsContent>
        {/* Toujours monté : changer d'onglet ne doit pas effacer un profil en cours de saisie. */}
        <TabsContent value="profile" forceMount className="data-[state=inactive]:hidden">
          <ProfileTab
            client={client}
            program={program}
            onChange={handleProgramChange}
            onSaveClient={handleSaveClient}
            onDirtyChange={setProfileDirty}
            saveRef={saveProfile}
            onEraseHealthData={handleEraseHealthData}
          />
        </TabsContent>
        {minor ? null : (
          <TabsContent value="messages" forceMount className="data-[state=inactive]:hidden">
            <MessagesTab client={client} onDirtyChange={setReplyDirty} onSaveClient={handleSaveClient} />
          </TabsContent>
        )}
        <TabsContent value="bilan">
          <BilanTab client={client} program={program} onChange={handleProgramChange} onOpen={openTab} />
        </TabsContent>
        <TabsContent value="phases">
          <StartDateField program={program} onChange={handleProgramChange} />
          <PhasesTab program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="schedule">
          <ScheduleTab program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="sessions">
          <SessionsTab
            clientId={clientId}
            program={program}
            limits={programLimits(program, client.healthConsent.status === 'granted', minor)}
            nextMonth={minor ? undefined : { healthAllowed: client.healthConsent.status === 'granted', ageKnown: client.age !== null }}
            onChange={handleProgramChange}
          />
        </TabsContent>
        <TabsContent value="nutrition">
          <NutritionTab client={client} program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="progress">
          <ProgressTab client={client} program={program} onChange={handleProgramChange} />
        </TabsContent>
        {minor ? null : (
          <TabsContent value="photos">
            <PhotosTab client={client} onSaveClient={handleSaveClient} />
          </TabsContent>
        )}
        <TabsContent value="history">
          <WorkoutHistoryTab client={client} program={program} onChange={handleProgramChange} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

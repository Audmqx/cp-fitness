import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  deleteClient,
  eraseHealthData,
  fetchClient,
  resendInvite,
  saveProgram,
  updateClient,
  type ClientProfile,
  type ProgramData,
} from '@/api/coachApi'
import { MinorRules } from '@/components/admin/MinorRules'
import { isMinor } from '@/lib/minors'
import { ShowMealsDialog } from '@/components/admin/program/ShowMealsDialog'
import { showsNewMeals, unchangedMeals, withMeals } from '@/lib/meals-visibility'
import { NutritionTab } from '@/components/admin/program/NutritionTab'
import { OneRmTab } from '@/components/admin/program/OneRmTab'
import { PhasesTab } from '@/components/admin/program/PhasesTab'
import { PhysicalTestsTab } from '@/components/admin/program/PhysicalTestsTab'
import { PostureTab } from '@/components/admin/program/PostureTab'
import { ProfileTab } from '@/components/admin/program/ProfileTab'
import { ScheduleTab } from '@/components/admin/program/ScheduleTab'
import { SessionsTab } from '@/components/admin/program/SessionsTab'
import { WorkoutHistoryTab } from '@/components/admin/program/WorkoutHistoryTab'
import { discardUnsavedChanges, useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { normalizeProgram } from '@/lib/program-defaults'

// Chargées à la demande : ces onglets embarquent chart.js, inutile tant que le coach
// n'y clique pas.
const MonthlyBilanTab = lazy(() =>
  import('@/components/admin/program/MonthlyBilanTab').then((m) => ({ default: m.MonthlyBilanTab })),
)
const ProgressTab = lazy(() => import('@/components/admin/program/ProgressTab').then((m) => ({ default: m.ProgressTab })))
const WeeklyTrackingTab = lazy(() =>
  import('@/components/admin/program/WeeklyTrackingTab').then((m) => ({ default: m.WeeklyTrackingTab })),
)

/** Délai entre deux vérifications de l'accord santé, tant que le client n'a pas répondu. */
const CONSENT_CHECK_MS = 10_000

function TabFallback() {
  return <p className="text-sm text-muted-foreground">Chargement…</p>
}

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const clientId = Number(id)
  const navigate = useNavigate()
  const [client, setClient] = useState<ClientProfile | null>(null)
  const [program, setProgram] = useState<ProgramData | null>(null)
  const [savedProgram, setSavedProgram] = useState<ProgramData | null>(null)
  const [profileDirty, setProfileDirty] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [askMeals, setAskMeals] = useState(false)

  const programDirty = useMemo(
    () => JSON.stringify(program) !== JSON.stringify(savedProgram),
    [program, savedProgram],
  )
  useUnsavedChanges(programDirty || profileDirty)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchClient(clientId)
      const loaded = normalizeProgram(data.program)
      setClient(data.client)
      setProgram(loaded)
      setSavedProgram(loaded)
    } catch {
      toast.error('Impossible de charger ce client.')
    } finally {
      setLoading(false)
    }
  }, [clientId])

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

  function handleSaveClick() {
    if (program && showsNewMeals(program, savedProgram)) setAskMeals(true)
    else void handleSaveProgram(true)
  }

  async function handleSaveProgram(showMeals: boolean) {
    if (!program) return
    setAskMeals(false)
    setSaving(true)
    try {
      const { program: data, healthConsent } = await saveProgram(
        clientId,
        showMeals ? program : withMeals(program, unchangedMeals(program, savedProgram)),
      )
      const saved = normalizeProgram(data)
      setSavedProgram(saved)
      // Garder ce qui a été tapé pendant l'enregistrement.
      // Les repas non montrés restent à l'écran, comme modification non enregistrée.
      const shown = showMeals ? saved : withMeals(saved, program.nutrition.meals)
      setProgram((current) => (current === program ? shown : current))
      // Un refus efface aussi le poids et la taille du profil.
      const erased = healthConsent.status === 'refused' ? { heightCm: null, weightKg: null } : {}
      setClient((current) => (current ? { ...current, healthConsent, ...erased } : current))
      notifySaved(showMeals ? 'Programme enregistré.' : 'Enregistré. Le client ne voit pas les repas nouveaux ou modifiés.', healthConsent)
    } catch {
      toast.error("Échec de l'enregistrement du programme.")
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveClient(payload: Partial<ClientProfile>) {
    const updated = await updateClient(clientId, payload)
    setClient(updated)
    notifySaved('Profil enregistré.', updated.healthConsent)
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
      'Effacer définitivement les données de santé de ce client (antécédents, posture, douleurs, allergies, poids, taille, mensurations, mesures et tests de l’onglet Progression, tests physiques, bilan mensuel, fatigue) et les commentaires et notes de ses séances ? Les modifications non enregistrées du programme seront aussi perdues.',
    )
    if (!confirmed) return
    try {
      const data = await eraseHealthData(clientId)
      const loaded = normalizeProgram(data.program)
      setClient(data.client)
      setProgram(loaded)
      setSavedProgram(loaded)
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
  if (!client || !program) return <p className="text-muted-foreground">Client introuvable.</p>

  const minor = isMinor(client.age)

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div>
          <h1 className="text-xl font-semibold">{client.name}</h1>
          <p className="text-sm text-muted-foreground">{client.email ?? 'Pas encore activé'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {programDirty || profileDirty ? (
            <span role="status" className="text-xs text-primary">
              {programDirty ? 'Programme non enregistré' : 'Profil non enregistré'}
            </span>
          ) : null}
          <Button variant="outline" size="sm" onClick={handleResendInvite}>
            Renvoyer l'invitation
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            Supprimer
          </Button>
          <Button size="sm" onClick={handleSaveClick} disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </div>
      </div>

      {askMeals ? (
        <ShowMealsDialog onClose={() => setAskMeals(false)} onSave={(showMeals) => void handleSaveProgram(showMeals)} />
      ) : null}

      {minor ? <MinorRules /> : null}

      <Tabs defaultValue="profile">
        <TabsList className="w-full justify-start overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="profile">Profil</TabsTrigger>
          <TabsTrigger value="posture">{minor ? 'Douleurs' : 'Bilan postural'}</TabsTrigger>
          {minor ? null : <TabsTrigger value="physical">Tests physiques</TabsTrigger>}
          <TabsTrigger value="phases">Phases</TabsTrigger>
          <TabsTrigger value="schedule">Planning</TabsTrigger>
          <TabsTrigger value="sessions">Séances</TabsTrigger>
          <TabsTrigger value="nutrition">Nutrition</TabsTrigger>
          <TabsTrigger value="progress">Progression</TabsTrigger>
          <TabsTrigger value="tracking">Suivi hebdo</TabsTrigger>
          {minor ? null : <TabsTrigger value="monthly">Bilan mensuel</TabsTrigger>}
          {minor ? null : <TabsTrigger value="onerm">1RM</TabsTrigger>}
          <TabsTrigger value="history">Historique</TabsTrigger>
        </TabsList>
        {/* Toujours monté : changer d'onglet ne doit pas effacer un profil en cours de saisie. */}
        <TabsContent value="profile" forceMount className="data-[state=inactive]:hidden">
          <ProfileTab
            client={client}
            program={program}
            onChange={handleProgramChange}
            onSaveClient={handleSaveClient}
            onDirtyChange={setProfileDirty}
            onEraseHealthData={handleEraseHealthData}
          />
        </TabsContent>
        <TabsContent value="posture">
          <PostureTab client={client} program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="physical">
          <PhysicalTestsTab client={client} program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="phases">
          <PhasesTab program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="schedule">
          <ScheduleTab program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="sessions">
          <SessionsTab clientId={clientId} program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="nutrition">
          <NutritionTab client={client} program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="progress">
          <Suspense fallback={<TabFallback />}>
            <ProgressTab client={client} program={program} onChange={handleProgramChange} />
          </Suspense>
        </TabsContent>
        <TabsContent value="tracking">
          <Suspense fallback={<TabFallback />}>
            <WeeklyTrackingTab client={client} program={program} onChange={handleProgramChange} />
          </Suspense>
        </TabsContent>
        <TabsContent value="monthly">
          <Suspense fallback={<TabFallback />}>
            <MonthlyBilanTab client={client} program={program} onChange={handleProgramChange} />
          </Suspense>
        </TabsContent>
        <TabsContent value="onerm">
          <OneRmTab />
        </TabsContent>
        <TabsContent value="history">
          <WorkoutHistoryTab clientId={clientId} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

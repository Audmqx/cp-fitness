import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  deleteClient,
  fetchClient,
  resendInvite,
  saveProgram,
  updateClient,
  type ClientProfile,
  type ProgramData,
} from '@/api/coachApi'
import { ExportTab } from '@/components/admin/program/ExportTab'
import { NutritionTab } from '@/components/admin/program/NutritionTab'
import { PhasesTab } from '@/components/admin/program/PhasesTab'
import { ProfileTab } from '@/components/admin/program/ProfileTab'
import { ProgressTab } from '@/components/admin/program/ProgressTab'
import { ScheduleTab } from '@/components/admin/program/ScheduleTab'
import { SessionsTab } from '@/components/admin/program/SessionsTab'
import { WorkoutHistoryTab } from '@/components/admin/program/WorkoutHistoryTab'

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const clientId = Number(id)
  const navigate = useNavigate()
  const [client, setClient] = useState<ClientProfile | null>(null)
  const [program, setProgram] = useState<ProgramData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchClient(clientId)
      setClient(data.client)
      setProgram(data.program)
    } catch {
      toast.error('Impossible de charger ce client.')
    } finally {
      setLoading(false)
    }
  }, [clientId])

  useEffect(() => {
    load()
  }, [load])

  function handleProgramChange(patch: Partial<ProgramData>) {
    setProgram((prev) => (prev ? { ...prev, ...patch } : prev))
  }

  async function handleSaveProgram() {
    if (!program) return
    setSaving(true)
    try {
      const saved = await saveProgram(clientId, program)
      setProgram(saved)
      toast.success('Programme enregistré.')
    } catch {
      toast.error("Échec de l'enregistrement du programme.")
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveClient(payload: Partial<ClientProfile>) {
    const updated = await updateClient(clientId, payload)
    setClient(updated)
    toast.success('Profil enregistré.')
  }

  async function handleResendInvite() {
    try {
      const link = await resendInvite(clientId)
      navigator.clipboard.writeText(link)
      toast.success('Invitation renvoyée, lien copié dans le presse-papiers.')
    } catch {
      toast.error("Échec du renvoi de l'invitation.")
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Supprimer définitivement ${client?.name ?? 'ce client'} ?`)) return
    try {
      await deleteClient(clientId)
      toast.success('Client supprimé.')
      navigate('/admin')
    } catch {
      toast.error('Échec de la suppression.')
    }
  }

  if (loading) return <p className="text-muted-foreground">Chargement...</p>
  if (!client || !program) return <p className="text-muted-foreground">Client introuvable.</p>

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-6 flex flex-wrap items-center justify-between gap-3 border-b bg-background/95 px-6 py-3 backdrop-blur">
        <div>
          <h1 className="text-xl font-semibold">{client.name}</h1>
          <p className="text-sm text-muted-foreground">{client.email ?? 'Pas encore activé'}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleResendInvite}>
            Renvoyer l'invitation
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            Supprimer
          </Button>
          <Button size="sm" onClick={handleSaveProgram} disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile">Profil</TabsTrigger>
          <TabsTrigger value="phases">Phases</TabsTrigger>
          <TabsTrigger value="schedule">Planning</TabsTrigger>
          <TabsTrigger value="sessions">Séances</TabsTrigger>
          <TabsTrigger value="nutrition">Nutrition</TabsTrigger>
          <TabsTrigger value="progress">Progression</TabsTrigger>
          <TabsTrigger value="history">Historique</TabsTrigger>
          <TabsTrigger value="export">Export</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <ProfileTab client={client} program={program} onChange={handleProgramChange} onSaveClient={handleSaveClient} />
        </TabsContent>
        <TabsContent value="phases">
          <PhasesTab program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="schedule">
          <ScheduleTab program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="sessions">
          <SessionsTab program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="nutrition">
          <NutritionTab program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="progress">
          <ProgressTab program={program} onChange={handleProgramChange} />
        </TabsContent>
        <TabsContent value="history">
          <WorkoutHistoryTab clientId={clientId} />
        </TabsContent>
        <TabsContent value="export">
          <ExportTab client={client} program={program} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

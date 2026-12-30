import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { createClient, fetchClients, importLegacyClient, type ClientProfile, type ClientSummary } from '@/api/coachApi'

const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé']
const SEXES = ['Homme', 'Femme']

const STATUS_LABEL: Record<ClientSummary['status'], string> = {
  invited: 'Invité',
  active: 'Actif',
  archived: 'Archivé',
}

const STATUS_VARIANT: Record<ClientSummary['status'], 'outline' | 'default' | 'secondary'> = {
  invited: 'outline',
  active: 'default',
  archived: 'secondary',
}

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  sex: '',
  age: '',
  heightCm: '',
  weightKg: '',
  level: '',
  programDurationWeeks: '',
}

export function ClientsListPage() {
  const navigate = useNavigate()
  const [clients, setClients] = useState<ClientSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [creating, setCreating] = useState(false)
  const [inviteLink, setInviteLink] = useState<string | null>(null)
  const [invitedByEmail, setInvitedByEmail] = useState(false)
  const [importing, setImporting] = useState(false)

  async function loadClients() {
    setLoading(true)
    try {
      setClients(await fetchClients())
    } catch {
      toast.error('Impossible de charger les clients.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClients()
  }, [])

  async function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImporting(true)
    try {
      const text = await file.text()
      const legacyJson = JSON.parse(text)
      await importLegacyClient(legacyJson)
      toast.success('Client importé, sans ses données de santé : son accord est nécessaire.')
      await loadClients()
    } catch {
      toast.error("Échec de l'import. Vérifie que le fichier est un export valide.")
    } finally {
      setImporting(false)
    }
  }

  function set<K extends keyof typeof emptyForm>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleCreate() {
    setCreating(true)
    try {
      const payload: Partial<ClientProfile> = {
        name: form.name,
        email: form.email || null,
        phone: form.phone || null,
        sex: form.sex || null,
        age: form.age ? Number(form.age) : null,
        heightCm: form.heightCm ? Number(form.heightCm) : null,
        weightKg: form.weightKg ? Number(form.weightKg) : null,
        level: form.level || null,
        programDurationWeeks: form.programDurationWeeks ? Number(form.programDurationWeeks) : null,
      }
      const result = await createClient(payload)
      setInviteLink(result.inviteLink)
      setInvitedByEmail(result.emailSent)
      if (payload.email && !result.emailSent) {
        toast.error("L'email d'invitation n'a pas pu être envoyé — partagez le lien manuellement.")
      }
    } catch {
      toast.error('Échec de la création du client.')
    } finally {
      setCreating(false)
    }
  }

  function handleDialogClose() {
    setDialogOpen(false)
    setForm(emptyForm)
    setInviteLink(null)
    setInvitedByEmail(false)
    loadClients()
  }

  function copyInviteLink() {
    if (!inviteLink) return
    navigator.clipboard.writeText(inviteLink)
    toast.success('Lien copié.')
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Clients</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => document.getElementById('legacy-import-input')?.click()} disabled={importing}>
            {importing ? 'Import…' : 'Importer (legacy)'}
          </Button>
          <input
            id="legacy-import-input"
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(event) => void handleImportFile(event)}
          />
          <Dialog open={dialogOpen} onOpenChange={(open) => (open ? setDialogOpen(true) : handleDialogClose())}>
            <Button onClick={() => setDialogOpen(true)}>Nouveau client</Button>
          <DialogContent>
            {inviteLink ? (
              <>
                <DialogHeader>
                  <DialogTitle>Client créé</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                  {invitedByEmail
                    ? 'Un email d\u2019invitation a été envoyé au client. Vous pouvez aussi partager ce lien directement.'
                    : "Partagez ce lien avec le client pour qu'il active son compte."}{' '}
                  Il est valable 14 jours.
                </p>
                <Input readOnly value={inviteLink} onFocus={(event) => event.target.select()} />
                <DialogFooter>
                  <Button variant="outline" onClick={copyInviteLink}>
                    Copier le lien
                  </Button>
                  <Button onClick={handleDialogClose}>Fermer</Button>
                </DialogFooter>
              </>
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle>Nouveau client</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Nom">
                    <Input value={form.name} onChange={(event) => set('name', event.target.value)} />
                  </Field>
                  <Field label="Email">
                    <Input type="email" value={form.email} onChange={(event) => set('email', event.target.value)} />
                  </Field>
                  <Field label="Téléphone">
                    <Input value={form.phone} onChange={(event) => set('phone', event.target.value)} />
                  </Field>
                  <Field label="Sexe">
                    <Select value={form.sex || undefined} onValueChange={(value) => set('sex', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="—" />
                      </SelectTrigger>
                      <SelectContent>
                        {SEXES.map((sex) => (
                          <SelectItem key={sex} value={sex}>
                            {sex}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Âge">
                    <Input type="number" value={form.age} onChange={(event) => set('age', event.target.value)} />
                  </Field>
                  <Field label="Taille (cm)">
                    <Input type="number" value={form.heightCm} onChange={(event) => set('heightCm', event.target.value)} />
                  </Field>
                  <Field label="Poids (kg)">
                    <Input type="number" value={form.weightKg} onChange={(event) => set('weightKg', event.target.value)} />
                  </Field>
                  <Field label="Niveau">
                    <Select value={form.level || undefined} onValueChange={(value) => set('level', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="—" />
                      </SelectTrigger>
                      <SelectContent>
                        {LEVELS.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Durée (sem.)">
                    <Input
                      type="number"
                      value={form.programDurationWeeks}
                      onChange={(event) => set('programDurationWeeks', event.target.value)}
                    />
                  </Field>
                </div>
                <DialogFooter>
                  <Button onClick={handleCreate} disabled={creating || !form.name}>
                    {creating ? 'Création…' : 'Créer le client'}
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Chargement...</p>
      ) : clients.length === 0 ? (
        <p className="text-muted-foreground">Aucun client pour l'instant.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Niveau</TableHead>
              <TableHead>Dernière mise à jour</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((client) => (
              <TableRow key={client.id} className="cursor-pointer" onClick={() => navigate(`/admin/clients/${client.id}`)}>
                <TableCell className="font-medium">{client.name}</TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANT[client.status]}>{STATUS_LABEL[client.status]}</Badge>
                </TableCell>
                <TableCell>{client.level ?? '—'}</TableCell>
                <TableCell>{new Date(client.updatedAt).toLocaleDateString('fr-FR')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  )
}

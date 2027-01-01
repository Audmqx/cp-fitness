import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TodoList } from '@/components/admin/TodoList'
import { LoadError } from '@/components/LoadError'
import { MinorRules } from '@/components/admin/MinorRules'
import { isMinor } from '@/lib/minors'
import { createClient, fetchClients, type ClientProfile, type ClientSummary } from '@/api/coachApi'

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
  level: '',
  programDurationWeeks: '',
}

export function ClientsListPage() {
  const navigate = useNavigate()
  const [clients, setClients] = useState<ClientSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [parentalConsent, setParentalConsent] = useState(false)
  const [creating, setCreating] = useState(false)
  const [inviteLink, setInviteLink] = useState<string | null>(null)
  const [invitedByEmail, setInvitedByEmail] = useState(false)

  async function loadClients() {
    setLoading(true)
    setFailed(false)
    try {
      setClients(await fetchClients())
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClients()
  }, [])

  const minor = isMinor(Number(form.age))

  function set<K extends keyof typeof emptyForm>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleCreate() {
    setCreating(true)
    try {
      const payload: Partial<ClientProfile> & { parentalConsent?: true } = {
        name: form.name,
        email: form.email || null,
        phone: form.phone || null,
        sex: form.sex || null,
        age: Number(form.age),
        ...(minor ? { parentalConsent: true as const } : {}),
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
    if (creating) return
    const started = Object.values(form).some(Boolean)
    if (!inviteLink && started && !window.confirm('Fermer sans créer le client ? La saisie sera perdue.')) return
    setDialogOpen(false)
    setForm(emptyForm)
    setParentalConsent(false)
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
      <TodoList />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="titre text-xl">Clients</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Dialog open={dialogOpen} onOpenChange={(open) => (open ? setDialogOpen(true) : handleDialogClose())}>
            <Button onClick={() => setDialogOpen(true)}>Nouveau client</Button>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
            {inviteLink ? (
              <>
                <DialogHeader>
                  <DialogTitle>Client créé</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                  {invitedByEmail
                    ? 'Un email d\u2019invitation a été envoyé au client. Vous pouvez aussi partager ce lien directement.'
                    : "Partagez ce lien avec le client pour qu'il active son compte."}{' '}
                  Il est valable 14 jours. Le client choisit son mot de passe, puis répond sur ses données de santé : ne notez
                  rien sur sa santé avant son accord. Pas de suite après le bilan ? Supprimez sa fiche, au plus tard 3 mois après
                  l’appel.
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
                  <Field label="Âge (obligatoire)">
                    <Input type="number" min={1} aria-label="Âge" value={form.age} onChange={(event) => set('age', event.target.value)} />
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
                {minor ? (
                  <>
                    <label className="flex min-h-11 items-center gap-3 text-sm">
                      <Checkbox checked={parentalConsent} onCheckedChange={(checked) => setParentalConsent(checked === true)} />
                      J’ai l’accord parental signé, sur papier.
                    </label>
                    <MinorRules open />
                  </>
                ) : null}
                {minor ? null : (
                <p className="text-sm text-muted-foreground">
                  Le poids et la taille se notent ensuite dans le profil, avec l’accord santé du client.
                </p>
                )}
                {minor && !parentalConsent ? <p className="text-sm">Cochez l’accord parental pour continuer.</p> : null}
                <DialogFooter>
                  <Button onClick={handleCreate} disabled={creating || !form.name || !(Number(form.age) >= 1) || (minor && !parentalConsent)}>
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
      ) : failed ? (
        <LoadError message="Vos clients n’ont pas pu se charger." onRetry={() => void loadClients()} />
      ) : clients.length === 0 ? (
        <p className="text-muted-foreground">Aucun client pour l'instant.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="hidden sm:table-cell">Niveau</TableHead>
              <TableHead className="hidden sm:table-cell">Dernière mise à jour</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((client) => (
              <TableRow key={client.id} className="cursor-pointer" onClick={() => navigate(`/admin/clients/${client.id}`)}>
                <TableCell className="font-medium whitespace-normal">
                  {client.name}
                  <span className="block text-sm font-normal text-muted-foreground sm:hidden">
                    {[client.level, `mis à jour le ${new Date(client.updatedAt).toLocaleDateString('fr-FR')}`].filter(Boolean).join(', ')}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANT[client.status]}>{STATUS_LABEL[client.status]}</Badge>
                </TableCell>
                <TableCell className="hidden sm:table-cell">{client.level ?? '—'}</TableCell>
                <TableCell className="hidden sm:table-cell">{new Date(client.updatedAt).toLocaleDateString('fr-FR')}</TableCell>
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

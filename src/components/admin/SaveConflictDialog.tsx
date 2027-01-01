import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface SaveConflictDialogProps {
  /** Parties changées sur les deux écrans, en clair. */
  parts: string[]
  onKeepMine: () => void
  onTakeOther: () => void
  onClose: () => void
}

export function SaveConflictDialog({ parts, onKeepMine, onTakeOther, onClose }: SaveConflictDialogProps) {
  const list = parts.join(', ')
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Modifié aussi sur un autre écran</DialogTitle>
          <DialogDescription>
            Rien n’a été enregistré ni perdu. Vous avez changé la même partie sur deux écrans : {list}. Laquelle garder ? L’autre version de cette partie sera abandonnée. Le reste est réuni
            automatiquement.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button className="h-11 w-full" onClick={onKeepMine}>
            Garder ce que j’ai sur cet écran
          </Button>
          <Button variant="outline" className="h-11 w-full" onClick={onTakeOther}>
            Prendre la version de l’autre écran
          </Button>
          <Button variant="ghost" className="h-11 w-full" onClick={onClose}>
            Annuler
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

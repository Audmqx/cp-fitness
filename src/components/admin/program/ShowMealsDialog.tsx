import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface ShowMealsDialogProps {
  onClose: () => void
  /** `showMeals` : le client verra les repas modifiés. Sinon ils restent un brouillon, non enregistré. */
  onSave: (showMeals: boolean) => void
}

export function ShowMealsDialog({ onClose, onSave }: ShowMealsDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Montrer ces repas au client ?</DialogTitle>
          <DialogDescription>
            Vous avez ajouté ou modifié des repas. Avant l’avis d’un juriste, ne montrez pas de repas personnalisé : ce conseil
            peut relever du métier de diététicien. Sans les repas, tout le reste est enregistré, et vos repas restent à l’écran
            jusqu’à la fermeture de la page.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={() => onSave(true)}>
            Montrer les repas
          </Button>
          <Button className="h-11" onClick={() => onSave(false)}>
            Enregistrer sans les repas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

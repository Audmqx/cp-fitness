import { useRef } from 'react'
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
  /** `showMeals` : le client verra les repas modifiés. Sinon ils restent à l'écran, non enregistrés. */
  onSave: (showMeals: boolean) => void
}

export function ShowMealsDialog({ onClose, onSave }: ShowMealsDialogProps) {
  const safeChoice = useRef<HTMLButtonElement>(null)

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent
        className="sm:max-w-lg"
        onOpenAutoFocus={(event) => {
          // La touche Entrée doit déclencher le choix prudent.
          event.preventDefault()
          safeChoice.current?.focus()
        }}
      >
        <DialogHeader>
          <DialogTitle>Montrer ces repas au client ?</DialogTitle>
          <DialogDescription>
            Avant l’avis d’un juriste, ne montrez pas de repas personnalisé : ce conseil peut relever du métier de diététicien.
            Sans les repas nouveaux ou modifiés, tout le reste est publié. Ces repas restent à l’écran : gardez-les ensuite en
            brouillon pour ne pas les perdre. Un repas modifié disparaît aussi de l’espace du client.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={() => onSave(true)}>
            Publier avec les repas
          </Button>
          <Button ref={safeChoice} className="h-11" onClick={() => onSave(false)}>
            Publier sans les repas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

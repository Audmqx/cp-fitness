import { Button } from '@/components/ui/button'

/** Chargement raté : le dire, sans laisser croire qu'il n'y a rien. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p>{message} Vérifiez votre réseau, puis réessayez.</p>
      <Button variant="outline" className="h-11" onClick={onRetry}>
        Réessayer
      </Button>
    </div>
  )
}

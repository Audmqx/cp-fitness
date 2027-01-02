import type { ProgramData } from '@/api/coachApi'
import { Button } from '@/components/ui/button'
import { oldValues, WITHOUT_OLD_VALUES } from '@/lib/old-values'

interface OldValuesProps {
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

/** Valeurs notées dans les anciens onglets « Bilan mensuel » et « Tests physiques » : sans date, elles ne peuvent pas devenir une courbe. */
export function OldValues({ program, onChange }: OldValuesProps) {
  const values = oldValues(program)
  if (values.length === 0) return null

  function erase() {
    if (!window.confirm('Effacer ces anciennes valeurs ? Elles disparaîtront après « Enregistrer ».')) return
    onChange(WITHOUT_OLD_VALUES)
  }

  return (
    <details className="rounded-lg border px-4">
      <summary className="flex min-h-12 cursor-pointer justify-between gap-3 after:text-primary after:content-['▾'] items-center text-sm font-medium">Anciennes valeurs, sans date ({values.length})</summary>
      <div className="flex flex-col gap-3 pb-4 text-sm">
        <p className="text-muted-foreground">
          Notées dans les anciens onglets « Bilan mensuel » et « Tests physiques ». Vous seul les voyez. Pour en suivre une, notez-la dans un nouveau relevé.
        </p>
        <ul className="divide-y">
          {values.map(({ label, text }, index) => (
            <li key={index} className="flex flex-wrap justify-between gap-x-4 py-2">
              <span className="font-medium">{label}</span>
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <Button variant="destructive" className="h-11 self-start" onClick={erase}>
          Effacer ces anciennes valeurs
        </Button>
      </div>
    </details>
  )
}

import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export interface CardField<K extends string> {
  key: K
  label: string
  /** Largeur de la case dans la fiche (grille de 6 colonnes), par exemple `col-span-2`. */
  span: string
  type?: 'number'
  multiline?: boolean
}

interface FieldCardProps<K extends string> {
  title: string
  actions: ReactNode
  footer?: ReactNode
  fields: CardField<K>[]
  values: Record<K, string | number>
  onChange: (key: K, value: string) => void
}

/** Une ligne de tableau présentée en fiche, pour les écrans trop étroits. */
export function FieldCard<K extends string>({ title, actions, footer, fields, values, onChange }: FieldCardProps<K>) {
  return (
    <li className="rounded-lg border bg-muted/30 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="shrink-0 text-xs font-medium text-primary">{title}</span>
        {actions}
      </div>
      <div className="grid grid-cols-6 gap-3">
        {fields.map((field) => (
          <label key={field.key} className={cn('flex min-w-0 flex-col gap-1 text-xs text-muted-foreground', field.span)}>
            {field.label}
            {field.multiline ? (
              <Textarea
                className="text-foreground"
                value={values[field.key]}
                onChange={(event) => onChange(field.key, event.target.value)}
              />
            ) : (
              <Input
                className="text-foreground"
                type={field.type}
                value={values[field.key]}
                onChange={(event) => onChange(field.key, event.target.value)}
              />
            )}
          </label>
        ))}
      </div>
      {footer}
    </li>
  )
}

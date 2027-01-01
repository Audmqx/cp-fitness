import { Link } from 'react-router-dom'

/** Conseils généraux quand la séance ne peut pas se faire comme prévu. */
export function AdaptAdvice({ canAsk }: { canAsk: boolean }) {
  return (
    <details className="rounded-lg border border-border/70 px-4 py-2 text-sm">
      <summary className="flex min-h-11 cursor-pointer items-center font-medium">Moins de temps ou pas de matériel ?</summary>
      <ul className="flex list-disc flex-col gap-2 pb-2 pl-4 text-muted-foreground marker:text-primary">
        <li>
          <strong className="text-foreground">Moins de temps :</strong> faites une ou deux séries de moins par exercice, en gardant l’échauffement et les
          premiers exercices.
        </li>
        <li>
          <strong className="text-foreground">Ou enchaînez en superset :</strong> deux exercices qui ne font pas travailler les mêmes muscles, l’un après
          l’autre, puis reposez-vous. Gardez un vrai repos sur les exercices lourds ou difficiles.
        </li>
        <li>
          <strong className="text-foreground">Pas de matériel :</strong> gardez les exercices au poids du corps, avec plus de répétitions si c’est facile et des gestes propres, et
          passez les autres.
        </li>
        <li>
          Un doute ?{' '}
          {canAsk ? (
            <Link to="/entrainement/coach" className="text-primary underline underline-offset-4">
              Demandez à votre coach
            </Link>
          ) : (
            'Parlez-en à votre coach'
          )}
          .
        </li>
      </ul>
    </details>
  )
}

import logo from '@/assets/logo-cp.webp'
import { cn } from '@/lib/utils'

/** Logo de Charles (sigle « CP » doré sur cuir bleu). Même image que `public/favicon-2.png` ; les icônes de l’application ont plus de marge, pour ne pas être coupées en rond. */
export function BrandMark({ className }: { className?: string }) {
  return <img src={logo} alt="" width={240} height={240} className={cn('size-10 shrink-0 rounded-[22%] ring-1 ring-primary/50', className)} />
}

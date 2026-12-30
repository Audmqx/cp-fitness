import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { WorkoutPage } from '@/lib/workout'

export function TextPageCard({ page }: { page: Extract<WorkoutPage, { type: 'text' }> }) {
  const [lineIndex, setLineIndex] = useState(0)
  const line = page.lines[lineIndex] ?? ''

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
      <Card className="border border-border/70">
        <CardHeader className="pb-2">
          <span className="w-fit rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary uppercase">
            {page.blockTitle}
          </span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={lineIndex}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              <CardTitle className="text-base">{line}</CardTitle>
            </motion.div>
          </AnimatePresence>
        </CardHeader>
        {page.lines.length > 1 ? (
          <CardContent className="flex items-center justify-center gap-4 pt-0">
            <Button
              variant="outline"
              className="size-11"
              aria-label="Ligne précédente"
              disabled={lineIndex === 0}
              onClick={() => setLineIndex((current) => current - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm tabular-nums text-muted-foreground">
              {lineIndex + 1} / {page.lines.length}
            </span>
            <Button
              variant="outline"
              className="size-11"
              aria-label="Ligne suivante"
              disabled={lineIndex === page.lines.length - 1}
              onClick={() => setLineIndex((current) => current + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </CardContent>
        ) : null}
      </Card>
    </motion.div>
  )
}

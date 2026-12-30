import { motion } from 'framer-motion'
import { CirclePlay } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  formatLoad,
  formatSet,
  isTimedRow,
  parseDurationSeconds,
  parseRestSeconds,
  rowSetCount,
  videoLink,
  type ExerciseItem,
  setKey,
  EMPTY_DRAFT,
  type LastPerformance,
  type SetDraft,
  type SetSlot,
  type WorkoutPage,
} from '@/lib/workout'
import { RepSetRow } from './RepSetRow'
import { TimedSetRow } from './TimedSetRow'

interface ExercisePageCardProps {
  page: Extract<WorkoutPage, { type: 'exercise' }>
  slots: Record<string, SetSlot[]>
  drafts: Record<string, SetDraft>
  onDraft: (rowKey: string, slotIndex: number, draft: SetDraft) => void
  onValidateSlot: (rowKey: string, slotIndex: number, restSeconds: number) => void
  onClearSlot: (rowKey: string, slotIndex: number) => void
  onStartChrono: (rowKey: string, slotIndex: number, seconds: number, label: string) => void
  chronoRunning: boolean
  lastPerformance: (exercise: string) => LastPerformance | null
}

export function ExercisePageCard({
  page,
  slots,
  drafts,
  onDraft,
  onValidateSlot,
  onClearSlot,
  onStartChrono,
  chronoRunning,
  lastPerformance,
}: ExercisePageCardProps) {
  return (
    <div className="flex flex-col gap-3">
      {page.items.map((item, index) => (
        <ExerciseCard
          key={item.rowKey}
          item={item}
          index={index}
          slotValues={slots[item.rowKey] ?? []}
          draftFor={(slotIndex) => drafts[setKey(item.rowKey, slotIndex)] ?? EMPTY_DRAFT}
          onDraft={(slotIndex, draft) => onDraft(item.rowKey, slotIndex, draft)}
          onValidateSlot={(slotIndex) => onValidateSlot(item.rowKey, slotIndex, parseRestSeconds(item.row.rest))}
          onClearSlot={(slotIndex) => onClearSlot(item.rowKey, slotIndex)}
          onStartChrono={(slotIndex, seconds, label) => onStartChrono(item.rowKey, slotIndex, seconds, label)}
          chronoRunning={chronoRunning}
          lastPerformance={lastPerformance(item.row.exercise)}
        />
      ))}
    </div>
  )
}

interface ExerciseCardProps {
  item: ExerciseItem
  index: number
  slotValues: SetSlot[]
  draftFor: (slotIndex: number) => SetDraft
  onDraft: (slotIndex: number, draft: SetDraft) => void
  onValidateSlot: (slotIndex: number) => void
  onClearSlot: (slotIndex: number) => void
  onStartChrono: (slotIndex: number, seconds: number, label: string) => void
  chronoRunning: boolean
  lastPerformance: LastPerformance | null
}

function ExerciseCard({
  item,
  index,
  slotValues,
  draftFor,
  onDraft,
  onValidateSlot,
  onClearSlot,
  onStartChrono,
  chronoRunning,
  lastPerformance,
}: ExerciseCardProps) {
  const { row, blockTitle } = item
  const timed = isTimedRow(row)
  const setCount = rowSetCount(row)
  const plannedLoad = formatLoad(row.load)
  const video = videoLink(row.videoUrl ?? '')
  const durationSeconds = timed ? (parseDurationSeconds(row.reps) ?? 0) : 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
    >
      <Card className="border border-border/70 shadow-[0_8px_30px_-18px_rgba(0,0,0,0.6)]">
        <CardHeader className="gap-1.5 pb-2">
          <span className="w-fit rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary uppercase">
            {blockTitle}
          </span>
          <CardTitle className="text-xl font-semibold tracking-tight">{row.exercise}</CardTitle>
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-full bg-muted px-2 py-0.5">
              {row.sets} x {row.reps}
            </span>
            {plannedLoad ? (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">Charge prévue : {plannedLoad}</span>
            ) : null}
            {row.rir ? <span className="rounded-full bg-muted px-2 py-0.5">RIR {row.rir}</span> : null}
            {row.rest ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">{row.rest}</span> : null}
          </div>
          {row.note ? <p className="text-sm text-muted-foreground">{row.note}</p> : null}
          {video ? (
            <a
              href={video}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-fit items-center gap-2 min-h-11 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <CirclePlay className="size-4" />
              Voir la vidéo
            </a>
          ) : null}
          {lastPerformance ? (
            <div className="rounded-lg border border-border/70 px-3 py-2 text-sm">
              <p className="text-xs text-muted-foreground">
                La dernière fois ({new Date(lastPerformance.performedAt).toLocaleDateString('fr-FR')})
              </p>
              <p className="mt-0.5 font-medium tabular-nums">{lastPerformance.sets.map(formatSet).join(' · ')}</p>
            </div>
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {timed
            ? Array.from({ length: setCount }, (_, slotIndex) => (
                <TimedSetRow
                  key={slotIndex}
                  slotIndex={slotIndex}
                  setCount={setCount}
                  durationLabel={row.reps}
                  done={slotValues[slotIndex] ?? null}
                  disabled={chronoRunning}
                  onClear={() => onClearSlot(slotIndex)}
                  onStart={() => onStartChrono(slotIndex, durationSeconds, row.reps)}
                />
              ))
            : Array.from({ length: setCount }, (_, slotIndex) => (
                <RepSetRow
                  key={slotIndex}
                  slotIndex={slotIndex}
                  setCount={setCount}
                  targetReps={row.reps}
                  done={slotValues[slotIndex] ?? null}
                  draft={draftFor(slotIndex)}
                  onDraft={(draft) => onDraft(slotIndex, draft)}
                  onValidate={() => onValidateSlot(slotIndex)}
                  onClear={() => onClearSlot(slotIndex)}
                />
              ))}
        </CardContent>
      </Card>
    </motion.div>
  )
}

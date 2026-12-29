import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { isTimedRow, parseDurationSeconds, parseRestSeconds, rowSetCount, type ExerciseItem, type WorkoutPage } from '@/lib/workout'
import { RepSetRow } from './RepSetRow'
import { TimedSetRow } from './TimedSetRow'

type SetSlot = { load: string; reps: string; note: string } | null

interface ExercisePageCardProps {
  page: Extract<WorkoutPage, { type: 'exercise' }>
  slots: Record<string, SetSlot[]>
  onValidateSlot: (rowKey: string, slotIndex: number, load: string, reps: string, note: string, restSeconds: number) => void
  onStartChrono: (rowKey: string, slotIndex: number, seconds: number, label: string) => void
  countdownActive: boolean
}

export function ExercisePageCard({ page, slots, onValidateSlot, onStartChrono, countdownActive }: ExercisePageCardProps) {
  return (
    <div className="flex flex-col gap-3">
      {page.items.map((item, index) => (
        <ExerciseCard
          key={item.rowKey}
          item={item}
          index={index}
          slotValues={slots[item.rowKey] ?? []}
          onValidateSlot={(slotIndex, load, reps, note) =>
            onValidateSlot(item.rowKey, slotIndex, load, reps, note, parseRestSeconds(item.row.rest))
          }
          onStartChrono={(slotIndex, seconds, label) => onStartChrono(item.rowKey, slotIndex, seconds, label)}
          countdownActive={countdownActive}
        />
      ))}
    </div>
  )
}

interface ExerciseCardProps {
  item: ExerciseItem
  index: number
  slotValues: SetSlot[]
  onValidateSlot: (slotIndex: number, load: string, reps: string, note: string) => void
  onStartChrono: (slotIndex: number, seconds: number, label: string) => void
  countdownActive: boolean
}

function ExerciseCard({ item, index, slotValues, onValidateSlot, onStartChrono, countdownActive }: ExerciseCardProps) {
  const { row, blockTitle } = item
  const timed = isTimedRow(row)
  const setCount = rowSetCount(row)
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
            {row.rir ? <span className="rounded-full bg-muted px-2 py-0.5">RIR {row.rir}</span> : null}
            {row.rest ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">{row.rest}</span> : null}
          </div>
          {row.note ? <p className="text-sm text-muted-foreground">{row.note}</p> : null}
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
                  disabled={countdownActive}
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
                  onValidate={(load, reps, note) => onValidateSlot(slotIndex, load, reps, note)}
                />
              ))}
        </CardContent>
      </Card>
    </motion.div>
  )
}

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { estimateOneRepMax, ONE_RM_PERCENTAGES } from '@/lib/protocols'

export function OneRmTab() {
  const [exercise, setExercise] = useState('')
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [oneRm, setOneRm] = useState<number | null>(null)

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label>Exercice</Label>
          <Input value={exercise} onChange={(event) => setExercise(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Charge (kg)</Label>
          <Input type="number" min={0} value={weight} onChange={(event) => setWeight(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Reps réalisées</Label>
          <Input type="number" min={1} value={reps} onChange={(event) => setReps(event.target.value)} />
        </div>
      </div>

      <Button
        onClick={() => setOneRm(estimateOneRepMax(Number(weight), Number(reps)))}
        disabled={weight === '' || reps === ''}
        className="self-start"
      >
        Calculer
      </Button>

      {oneRm !== null && weight !== '' && reps !== '' && (
        <div className="flex flex-col gap-4">
          <p className="text-sm">
            1RM estimé : <strong>{oneRm} kg</strong>
            {exercise ? ` pour ${exercise}` : ''} (Epley)
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
            {ONE_RM_PERCENTAGES.map((percent) => (
              <Card key={percent} className="items-center gap-0.5 bg-muted p-2 text-center">
                <span className="text-sm font-semibold">{Math.round((oneRm * percent) / 100)} kg</span>
                <span className="text-xs text-muted-foreground">{percent}%</span>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

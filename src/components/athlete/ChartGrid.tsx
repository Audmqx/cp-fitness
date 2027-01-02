import { useState } from 'react'
import { ProgressChart } from '@/components/athlete/ProgressChart'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ChartLine } from '@/lib/follow-up'

/** Une carte par courbe. `limit` : courbes montrées avant « Voir les autres ». */
export function ChartGrid({ lines, limit = Infinity }: { lines: ChartLine[]; limit?: number }) {
  const [all, setAll] = useState(false)
  const shown = all ? lines : lines.slice(0, limit)
  const hidden = lines.length - shown.length
  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((line, index) => (
          <Card key={index} className="h-full">
            <CardHeader>
              <CardTitle>{line.label || 'Charge'}</CardTitle>
            </CardHeader>
            <CardContent>
              <ProgressChart line={line} />
            </CardContent>
          </Card>
        ))}
      </div>
      {hidden > 0 ? (
        <Button variant="outline" className="h-11 self-start" onClick={() => setAll(true)}>
          Voir {hidden > 1 ? `les ${hidden} autres courbes` : 'l’autre courbe'}
        </Button>
      ) : null}
    </div>
  )
}

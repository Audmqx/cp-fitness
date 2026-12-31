import { ProgressChart } from '@/components/athlete/ProgressChart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ChartLine } from '@/lib/follow-up'

/** Une carte par courbe. */
export function ChartGrid({ lines }: { lines: ChartLine[] }) {
  return (
    <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
      {lines.map((line, index) => (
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
  )
}

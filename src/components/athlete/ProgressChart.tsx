import { formatNumber, type ProgressLine } from '@/lib/follow-up'

const WIDTH = 320
const HEIGHT = 96
const PADDING = 10

/** Courbe légère en SVG : Chart.js reste réservé à l'espace coach pour garder l'espace client rapide. */
export function ProgressChart({ line }: { line: ProgressLine }) {
  const { points } = line
  const firstWeek = points[0].week
  const weekSpan = points[points.length - 1].week - firstWeek || 1
  const values = points.map((point) => point.value)
  const min = Math.min(...values)
  const span = Math.max(...values) - min

  const coords = points.map((point) => ({
    x: PADDING + ((point.week - firstWeek) / weekSpan) * (WIDTH - 2 * PADDING),
    y: span === 0 ? HEIGHT / 2 : HEIGHT - PADDING - ((point.value - min) / span) * (HEIGHT - 2 * PADDING),
  }))

  return (
    <div className="flex flex-col gap-3">
      {points.length > 1 ? (
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" aria-hidden>
          <line x1={0} x2={WIDTH} y1={HEIGHT - 0.5} y2={HEIGHT - 0.5} className="stroke-border" strokeWidth={1} />
          <polyline
            points={coords.map(({ x, y }) => `${x},${y}`).join(' ')}
            fill="none"
            className="stroke-primary"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {coords.map(({ x, y }, index) => (
            <circle key={index} cx={x} cy={y} r={4} className="fill-primary stroke-card" strokeWidth={2} />
          ))}
        </svg>
      ) : null}
      <ol className="flex flex-wrap gap-1.5">
        {points.map((point) => (
          <li key={point.week} className="rounded-md bg-muted px-2 py-1 text-xs tabular-nums">
            <span className="text-muted-foreground">S{point.week}</span> {formatNumber(point.value)}
          </li>
        ))}
      </ol>
    </div>
  )
}

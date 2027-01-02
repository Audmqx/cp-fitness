import { useState, type PointerEvent } from 'react'
import { chartTicks, formatNumber, type ChartLine } from '@/lib/follow-up'

const WIDTH = 320
const HEIGHT = 130
const LEFT = 38
const RIGHT = 10
const TOP = 10
const BOTTOM = 10

const withUnit = (value: number, unit: string) => `${formatNumber(value)}${unit ? ` ${unit}` : ''}`

/** Courbe légère en SVG : Chart.js reste réservé à l'espace coach pour garder l'espace client rapide. */
export function ProgressChart({ line }: { line: ChartLine }) {
  const { points, unit, scale = [] } = line
  const [touched, setTouched] = useState<number | null>(null)
  const first = points[0]
  const last = points[points.length - 1]
  const shown = touched === null ? undefined : points[touched]

  const ticks = chartTicks([...points.map((point) => point.value), ...scale])
  const low = ticks[0]
  const y = (value: number) => HEIGHT - BOTTOM - ((value - low) / (ticks[ticks.length - 1] - low)) * (HEIGHT - TOP - BOTTOM)
  const x = (value: number) => LEFT + RIGHT + ((value - first.x) / (last.x - first.x || 1)) * (WIDTH - LEFT - 2 * RIGHT)

  function pick(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const position = ((event.clientX - box.left) / box.width) * WIDTH
    const distances = points.map((point) => Math.abs(x(point.x) - position))
    setTouched(distances.indexOf(Math.min(...distances)))
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-2xl font-semibold">{withUnit(last.value, unit)}</span>
          <span className="text-sm text-muted-foreground">{last.label}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          {last === first ? 'Point de départ' : `${change(last.value - first.value, unit)} depuis le départ (${withUnit(first.value, unit)})`}
        </p>
      </div>

      {points.length > 1 ? (
        <div>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="w-full touch-pan-y"
            aria-hidden
            onPointerDown={pick}
            onPointerMove={pick}
            onPointerLeave={(event) => event.pointerType === 'mouse' && setTouched(null)}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={LEFT} x2={WIDTH} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeWidth={1} />
                <text x={LEFT - 6} y={y(tick) + 3.5} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                  {formatNumber(tick)}
                </text>
              </g>
            ))}
            {shown ? (
              <line x1={x(shown.x)} x2={x(shown.x)} y1={TOP} y2={HEIGHT - BOTTOM} className="stroke-muted-foreground" strokeWidth={1} />
            ) : null}
            <polyline
              points={points.map((point) => `${x(point.x)},${y(point.value)}`).join(' ')}
              fill="none"
              className="stroke-primary"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {points.map((point, index) => (
              <circle
                key={index}
                cx={x(point.x)}
                cy={y(point.value)}
                r={point === (shown ?? last) ? 5.5 : 4}
                className="fill-primary stroke-card"
                strokeWidth={2}
              />
            ))}
          </svg>
          <p aria-hidden className="mt-1 flex min-h-5 justify-between gap-2 pl-[12%] text-xs text-muted-foreground">
            {shown ? (
              <span className="mx-auto text-sm text-foreground">
                {shown.label} : <strong>{withUnit(shown.value, unit)}</strong>
              </span>
            ) : (
              <>
                <span>{first.label}</span>
                <span>{last.label}</span>
              </>
            )}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">La courbe apparaîtra dès la prochaine mesure.</p>
      )}

      {points.length > 1 ? (
        <details className="text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center text-primary underline underline-offset-4">Toutes les valeurs</summary>
          <ol className="flex flex-col">
            {[...points].reverse().map((point, index) => (
              <li key={index} className="flex justify-between gap-3 border-t border-border/70 py-2 tabular-nums">
                <span className="text-muted-foreground">{point.label}</span>
                {withUnit(point.value, unit)}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </div>
  )
}

/** Écart sans jugement : baisser ou monter n'est pas bon ou mauvais en soi. */
function change(delta: number, unit: string): string {
  const rounded = Math.round(delta * 100) / 100
  if (rounded === 0) return 'Stable'
  return `${rounded > 0 ? '+' : '−'}${withUnit(Math.abs(rounded), unit)}`
}

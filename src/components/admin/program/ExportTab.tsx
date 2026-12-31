import { useEffect } from 'react'
import { jsPDF } from 'jspdf'
import { Button } from '@/components/ui/button'
import { hasContent } from '@/lib/meals-visibility'
import { NUTRITION_NOTICE } from '@/lib/protocols'
import { useCoachAuth } from '@/stores/useCoachAuth'
import type { ClientProfile, ProgramData } from '@/api/coachApi'

interface ExportTabProps {
  client: ClientProfile
  program: ProgramData
}

const MEALS_WARNING =
  'Ce PDF contient les repas notés dans l’onglet Nutrition. Avant l’avis d’un juriste, ne remettez pas de repas personnalisé à un client. Générer quand même ?'

const MARGIN = 14
const PAGE_WIDTH = 210
const PAGE_HEIGHT = 297
const LINE_HEIGHT = 6

export function ExportTab({ client, program }: ExportTabProps) {
  const coach = useCoachAuth((state) => state.coach)
  const loadMe = useCoachAuth((state) => state.loadMe)

  useEffect(() => {
    if (!coach) loadMe().catch(() => undefined)
  }, [coach, loadMe])

  function generate() {
    if (program.nutrition.meals.some(hasContent) && !window.confirm(MEALS_WARNING)) return
    const doc = new jsPDF()
    let y = MARGIN

    function ensureSpace(lines = 1) {
      if (y + lines * LINE_HEIGHT > PAGE_HEIGHT - MARGIN) {
        doc.addPage()
        y = MARGIN
      }
    }

    function heading(text: string) {
      ensureSpace(2)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(14)
      doc.text(text, MARGIN, y)
      y += LINE_HEIGHT + 2
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
    }

    function subheading(text: string) {
      ensureSpace(2)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.text(text || '—', MARGIN, y)
      y += LINE_HEIGHT
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
    }

    function paragraph(content: string) {
      const wrapped = doc.splitTextToSize(content || '—', PAGE_WIDTH - MARGIN * 2) as string[]
      for (const part of wrapped) {
        ensureSpace()
        doc.text(part, MARGIN, y)
        y += LINE_HEIGHT
      }
    }

    function row(cells: string[], widths: number[]) {
      ensureSpace()
      let x = MARGIN
      cells.forEach((cell, i) => {
        doc.text(cell || '—', x, y)
        x += widths[i]
      })
      y += LINE_HEIGHT
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(22)
    doc.text('Programme d\u2019entra\u00eenement', MARGIN, 50)
    doc.setFontSize(13)
    doc.setFont('helvetica', 'normal')
    doc.text(`Client : ${client.name}`, MARGIN, 65)
    doc.text(`Coach : ${coach?.name ?? '—'}`, MARGIN, 73)
    doc.text(`Niveau : ${client.level ?? '—'}`, MARGIN, 81)
    doc.text(`Durée : ${client.programDurationWeeks ? `${client.programDurationWeeks} semaines` : '—'}`, MARGIN, 89)
    doc.addPage()
    y = MARGIN

    heading('Phases du programme')
    if (program.phases.length === 0) {
      paragraph('Aucune phase définie.')
    } else {
      row(['Phase', 'Semaines', 'Intensité', 'Description'], [40, 25, 25, 90])
      for (const phase of program.phases) {
        row([phase.label, String(phase.weeks), `${phase.intensityPct}%`, phase.description], [40, 25, 25, 90])
      }
    }
    y += 4

    heading('Planning hebdomadaire')
    if (program.weeklySchedule.length === 0) {
      paragraph('Aucun planning défini.')
    } else {
      for (const item of program.weeklySchedule) {
        paragraph(`${item.day} — ${item.description}`)
      }
    }

    for (const session of program.sessions) {
      doc.addPage()
      y = MARGIN
      heading(`${session.label}${session.subtitle ? ' — ' + session.subtitle : ''}`)
      for (const block of session.blocks) {
        subheading(block.title || (block.isText ? 'Notes' : 'Exercices'))
        if (block.isText) {
          for (const l of block.lines ?? []) paragraph(`• ${l}`)
        } else {
          row(['Exercice', 'Séries', 'Reps', 'Charge', 'Note'], [55, 20, 20, 25, 60])
          for (const r of block.rows ?? []) {
            row([r.exercise, r.sets, r.reps, r.load, r.note], [55, 20, 20, 25, 60])
          }
        }
        y += 2
      }
    }

    doc.addPage()
    y = MARGIN
    heading('Nutrition')
    paragraph(NUTRITION_NOTICE)
    y += 4
    const macros = program.nutrition.macros
    paragraph(`Kcal : ${macros.kcal} · Protéines : ${macros.protein} g · Glucides : ${macros.carbs} g · Lipides : ${macros.fat} g`)
    y += 2
    for (const meal of program.nutrition.meals) {
      subheading(meal.name)
      if (meal.recipe) paragraph(meal.recipe)
      for (const item of meal.items) {
        paragraph(`- ${item.name} (P${item.protein}/G${item.carbs}/L${item.fat})`)
      }
    }

    if (program.loadProgress.length > 0) {
      doc.addPage()
      y = MARGIN
      heading('Progression des charges')
      const weekCount = Math.max(0, ...program.loadProgress.map((line) => line.values.length))
      const weekWidth = Math.max(10, Math.floor(140 / Math.max(1, weekCount)))
      row(['Exercice', ...Array.from({ length: weekCount }, (_, i) => `S${i + 1}`), 'Delta'], [40, ...Array(weekCount).fill(weekWidth), 20])
      for (const line of program.loadProgress) {
        const numeric = line.values.filter((v): v is number => v !== null && Number.isFinite(v))
        const delta =
          numeric.length >= 2
            ? `${numeric[numeric.length - 1] - numeric[0] >= 0 ? '+' : ''}${(numeric[numeric.length - 1] - numeric[0]).toFixed(1)}kg`
            : '—'
        row(
          [line.label, ...line.values.map((v) => (v === null ? '—' : String(v))), delta],
          [40, ...Array(weekCount).fill(weekWidth), 20],
        )
      }
      y += 4
    }

    if (program.monthlyMetrics.length > 0) {
      heading('Bilan mensuel — métriques corporelles')
      row(['Mesure', 'Départ', 'Actuel', 'Évolution'], [55, 30, 30, 60])
      for (const metric of program.monthlyMetrics) {
        const evolution =
          Number.isFinite(metric.start) && Number.isFinite(metric.current)
            ? `${metric.current - metric.start >= 0 ? '+' : ''}${(metric.current - metric.start).toFixed(1)} ${metric.unit}`
            : '—'
        row([metric.label, String(metric.start), String(metric.current), evolution], [55, 30, 30, 60])
      }
    }

    doc.save(`programme_${client.name.replace(/\s+/g, '_')}.pdf`)
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Génère un PDF complet du programme : phases, planning, séances détaillées, nutrition,
        progression des charges et bilan mensuel.
      </p>
      <Button onClick={generate} className="self-start">
        Générer le PDF du programme
      </Button>
    </div>
  )
}

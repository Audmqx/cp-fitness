import { X } from 'lucide-react'
import { jsPDF } from 'jspdf'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ClientProfile, ProgramData } from '@/api/coachApi'

type Invoice = ProgramData['invoice']
type InvoiceLine = Invoice['lines'][number]

interface InvoiceTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const MARGIN = 14
const PAGE_WIDTH = 210
const PAGE_HEIGHT = 297
const LINE_HEIGHT = 6

function formatEuro(value: number) {
  return value.toFixed(2).replace('.', ',') + ' €'
}

export function InvoiceTab({ client, program, onChange }: InvoiceTabProps) {
  const invoice = program.invoice

  function update(patch: Partial<Invoice>) {
    onChange({ invoice: { ...invoice, ...patch } })
  }

  function updateLine(index: number, patch: Partial<InvoiceLine>) {
    update({ lines: invoice.lines.map((line, i) => (i === index ? { ...line, ...patch } : line)) })
  }

  const totalHT = invoice.lines.reduce((sum, line) => sum + line.qty * line.unitPrice, 0)
  const totalTTC = totalHT * (1 + invoice.tvaPercent / 100)

  function generate() {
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
    doc.text(invoice.type || 'Devis', MARGIN, 30)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text(`N° : ${invoice.number || '—'}`, MARGIN, 40)
    doc.text(`Date : ${invoice.date || '—'}`, MARGIN, 46)
    doc.text(`Validité / Échéance : ${invoice.validity || '—'}`, MARGIN, 52)
    y = 64

    heading('Prestataire')
    paragraph(invoice.provider)
    y += 2

    heading('Client')
    paragraph(invoice.client)
    y += 2

    heading('Prestations')
    row(['Description', 'Qté', 'P.U. €', 'Total €'], [100, 20, 30, 30])
    doc.setLineWidth(0.2)
    doc.line(MARGIN, y - 4, PAGE_WIDTH - MARGIN, y - 4)
    for (const line of invoice.lines) {
      row(
        [line.description, String(line.qty), formatEuro(line.unitPrice), formatEuro(line.qty * line.unitPrice)],
        [100, 20, 30, 30],
      )
    }
    y += 2

    doc.setFont('helvetica', 'bold')
    row([`Total HT : ${formatEuro(totalHT)}`], [0])
    row([`TVA : ${invoice.tvaPercent}%`], [0])
    row([`Total TTC : ${formatEuro(totalTTC)}`], [0])
    doc.setFont('helvetica', 'normal')
    y += 2

    heading('Conditions / Notes')
    paragraph(invoice.notes)

    doc.save(`${(invoice.type || 'Devis').toLowerCase()}_${invoice.number || 'document'}.pdf`)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>N° document</Label>
          <Input value={invoice.number} onChange={(event) => update({ number: event.target.value })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Date</Label>
          <Input placeholder="JJ/MM/AAAA" value={invoice.date} onChange={(event) => update({ date: event.target.value })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Type</Label>
          <Select value={invoice.type} onValueChange={(value) => update({ type: value as Invoice['type'] })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Devis">Devis</SelectItem>
              <SelectItem value="Facture">Facture</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Validité / Échéance</Label>
          <Input placeholder="30 jours" value={invoice.validity} onChange={(event) => update({ validity: event.target.value })} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Prestataire</Label>
          <Textarea
            rows={5}
            placeholder="Nom / SIRET / adresse / tél"
            value={invoice.provider}
            onChange={(event) => update({ provider: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Client</Label>
          <Textarea
            rows={5}
            placeholder={client.name}
            value={invoice.client}
            onChange={(event) => update({ client: event.target.value })}
          />
        </div>
      </div>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Prestations</h3>
        <div className="flex flex-col gap-2">
          {invoice.lines.map((line, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2">
              <Input
                className="flex-1"
                placeholder="Description"
                value={line.description}
                onChange={(event) => updateLine(index, { description: event.target.value })}
              />
              <Input
                className="w-20"
                type="number"
                min={0}
                placeholder="Qté"
                value={line.qty}
                onChange={(event) => updateLine(index, { qty: Number(event.target.value) })}
              />
              <Input
                className="w-24"
                type="number"
                min={0}
                placeholder="P.U. €"
                value={line.unitPrice}
                onChange={(event) => updateLine(index, { unitPrice: Number(event.target.value) })}
              />
              <Button
                aria-label="Supprimer"
                variant="destructive"
                size="icon-sm"
                onClick={() => update({ lines: invoice.lines.filter((_, i) => i !== index) })}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => update({ lines: [...invoice.lines, { description: '', qty: 1, unitPrice: 0 }] })}
            className="self-start"
          >
            + Prestation
          </Button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-4 rounded-lg border p-4">
        <span className="text-sm font-medium">Total HT : {formatEuro(totalHT)}</span>
        <div className="flex items-center gap-1.5">
          <Label>TVA %</Label>
          <Input
            className="w-20"
            type="number"
            min={0}
            value={invoice.tvaPercent}
            onChange={(event) => update({ tvaPercent: Number(event.target.value) })}
          />
        </div>
        <span className="text-sm font-semibold">TTC : {formatEuro(totalTTC)}</span>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Conditions / Notes</Label>
        <Textarea value={invoice.notes} onChange={(event) => update({ notes: event.target.value })} />
      </div>

      <Button onClick={generate} className="self-start">
        Générer le PDF devis/facture
      </Button>
    </div>
  )
}

import type { PlannedExercise, ProgramBlock, ProgramExerciseRow, ProgramSession } from '@/api/coachApi'
import { exerciseCode } from './templates.ts'

export function parseDurationSeconds(text: string): number | null {
  const trimmed = text.trim().toLowerCase()
  const minMatch = /^(\d+(?:[.,]\d+)?)\s*min/.exec(trimmed)
  if (minMatch) return Math.round(parseFloat(minMatch[1].replace(',', '.')) * 60)
  const secMatch = /^(\d+(?:[.,]\d+)?)\s*(sec|s)\b/.exec(trimmed)
  if (secMatch) return Math.round(parseFloat(secMatch[1].replace(',', '.')))
  return null
}

export function parseRestSeconds(text: string): number {
  const parsed = parseDurationSeconds(text)
  return parsed ?? 0
}

export function isTimedRow(row: ProgramExerciseRow): boolean {
  return parseDurationSeconds(row.reps) !== null
}

export function rowSetCount(row: ProgramExerciseRow): number {
  const parsed = parseInt(row.sets, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

export interface ExerciseItem {
  blockTitle: string
  row: ProgramExerciseRow
  rowKey: string
}

export interface ExercisePage {
  type: 'exercise'
  items: ExerciseItem[]
}

export interface TextPage {
  type: 'text'
  blockTitle: string
  lines: string[]
  blockKey: string
}

export type WorkoutPage = ExercisePage | TextPage

/** Détecte un code superset (A1, A2...) en début de nom d'exercice — cf. JJ_superLetter legacy. */
export function superLetter(name: string): string | null {
  const match = /^([A-Za-z])(\d+)\b/.exec(String(name ?? '').trim())
  return match ? match[1].toUpperCase() : null
}

export function buildWorkoutPages(session: ProgramSession): WorkoutPage[] {
  const pages: WorkoutPage[] = []
  let currentGroup: ExercisePage | null = null
  let currentLetter: string | null = null
  session.blocks.forEach((block: ProgramBlock, blockIndex) => {
    if (block.isText) {
      currentGroup = null
      currentLetter = null
      pages.push({
        type: 'text',
        blockTitle: block.title,
        lines: block.lines ?? [],
        blockKey: `b${blockIndex}`,
      })
      return
    }
    ;(block.rows ?? []).forEach((row, rowIndex) => {
      const letter = superLetter(row.exercise)
      const item: ExerciseItem = {
        blockTitle: block.title,
        row,
        rowKey: `b${blockIndex}-r${rowIndex}-${row.exercise}`,
      }
      if (letter && currentGroup && letter === currentLetter) {
        currentGroup.items.push(item)
      } else {
        currentGroup = { type: 'exercise', items: [item] }
        pages.push(currentGroup)
        currentLetter = letter
      }
    })
  })
  return pages
}

export function countTotalSets(session: ProgramSession): number {
  let total = 0
  session.blocks.forEach((block) => {
    if (block.isText) return
    ;(block.rows ?? []).forEach((row) => {
      total += rowSetCount(row)
    })
  })
  return total
}

/** Ce que la séance prévoyait, gardé avec elle : le programme peut changer ensuite. Les notes du coach n'en font pas partie. */
export function plannedExercises(session: ProgramSession): PlannedExercise[] {
  const short = (text: string | null) => String(text ?? '').slice(0, 255)
  return session.blocks
    .flatMap((block) => (block.isText ? [] : (block.rows ?? [])))
    .filter((row) => (row.exercise ?? '').trim() !== '')
    .slice(0, 200)
    .map((row) => ({ exercise: short(row.exercise), sets: short(row.sets), reps: short(row.reps), load: short(row.load), rir: short(row.rir) }))
}

/** Ressenti donné par le client en fin de séance. */
export const RATING_LABELS: Record<number, string> = { 1: 'Difficile', 2: 'Correcte', 3: 'Bien', 4: 'Excellent' }

export interface SetDraft {
  load: string
  reps: string
  note: string
}

export type SetSlot = SetDraft | null

export const EMPTY_DRAFT: SetDraft = { load: '', reps: '', note: '' }

export function setKey(rowKey: string, slotIndex: number): string {
  return `${rowKey}#${slotIndex}`
}

/** Charge prévue par le coach quand c'est un simple nombre, avec ou sans « kg ». */
export function plannedKilos(load: string | null | undefined): string {
  return /^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i.exec((load ?? '').trim())?.[1] ?? ''
}

/** Fourchette prévue : « 8–10 par jambe » donne 8 à 10. `null` pour « max », « 400 m » ou « 12-10-8 » : ne rien deviner. */
export function repsRange(reps: string): { low: number; high: number } | null {
  const match = /^(\d+)(?:\s*(?:[–-]|à)\s*(\d+))?\s*(?:$|\/\s*(?!\d)|\(|(?:par|chaque|reps?|répétitions?)(?![\p{L}]))/iu.exec(reps.trim())
  return match ? { low: Number(match[1]), high: Number(match[2] ?? match[1]) } : null
}

/**
 * Chiffres proposés pour une série pas encore touchée ; le client les corrige ou les valide.
 * Charge : série précédente du jour, sinon charge prévue, sinon dernière fois. Une charge prévue en texte (« léger »)
 * laisse la case vide : reprendre l'ancienne charge contredirait le coach.
 * Répétitions : série précédente du jour, sinon dernière fois à la même charge si elle reste dans la fourchette
 * prévue, sinon bas de cette fourchette.
 */
export function proposedSet(
  row: Pick<ProgramExerciseRow, 'reps' | 'load'>,
  slotIndex: number,
  done: SetSlot[],
  last: LastPerformance | null,
): SetDraft {
  const previous = done.slice(0, slotIndex).findLast(Boolean)
  if (previous) return { load: previous.load, reps: previous.reps, note: '' }
  const before = last?.sets[slotIndex] ?? last?.sets.at(-1)
  const planned = plannedKilos(row.load)
  const load = (row.load ?? '').trim() ? planned : plannedKilos(before?.load)
  const sameLoad = before !== undefined && parseNumber(before.load ?? '') === parseNumber(load)
  const range = repsRange(row.reps)
  const reached = sameLoad ? parseNumber(before.reps ?? '') : null
  const reps = range && (reached !== null && reached >= range.low && reached <= range.high ? reached : range.low)
  return { load, reps: reps ? String(reps) : '', note: '' }
}

export function countDoneSets(slots: Record<string, SetSlot[]>): number {
  return Object.values(slots).reduce((sum, rowSlots) => sum + rowSlots.filter(Boolean).length, 0)
}

export function sameSet(a: SetDraft, b: SetDraft): boolean {
  return a.load === b.load && a.reps === b.reps && a.note === b.note
}

/** Nom de l'exercice, lu dans sa clé : il reste connu même si le coach a changé la séance entre-temps. */
function exerciseName(rowKey: string): string {
  return rowKey.replace(/^b\d+-r\d+-/, '')
}

/** Saisies pas validées ou modifiées depuis : elles ne seraient pas envoyées au coach. */
export function unsavedSets(slots: Record<string, SetSlot[]>, drafts: Record<string, SetDraft>): string[] {
  return Object.entries(drafts).flatMap(([key, draft]) => {
    const separator = key.lastIndexOf('#')
    const rowKey = key.slice(0, separator)
    const slotIndex = Number(key.slice(separator + 1))
    const done = slots[rowKey]?.[slotIndex]
    const unsaved = done ? !sameSet(done, draft) : Boolean(draft.load.trim() || draft.reps.trim() || draft.note.trim())
    return unsaved ? [`${exerciseName(rowKey)}, série ${slotIndex + 1}`] : []
  })
}

/** Séries du programme pas validées, même jamais touchées : leurs cases déjà remplies ne sont pas envoyées. */
export function missingSetCount(pages: WorkoutPage[], slots: Record<string, SetSlot[]>): number {
  return pages
    .flatMap((page) => (page.type === 'exercise' ? page.items : []))
    .reduce((sum, { row, rowKey }) => sum + Math.max(0, rowSetCount(row) - (slots[rowKey] ?? []).filter(Boolean).length), 0)
}

/** Premier exercice avec une série pas validée, ou -1. */
export function firstIncompletePage(pages: WorkoutPage[], slots: Record<string, SetSlot[]>): number {
  return pages.findIndex((page) => missingSetCount([page], slots) > 0)
}

/** Séries validées dont l'exercice n'est plus à la même place : le coach a modifié la séance depuis. */
export function movedRowKeys(pages: WorkoutPage[], slots: Record<string, SetSlot[]>): string[] {
  const known = new Set(pages.flatMap((page) => (page.type === 'exercise' ? page.items.map((item) => item.rowKey) : [])))
  return Object.keys(slots).filter((rowKey) => !known.has(rowKey) && slots[rowKey].some(Boolean))
}

const COOL_DOWN_MS = 30 * 60_000

/** Fin de séance : maintenant, ou la dernière série si le client termine bien plus tard (le lendemain par exemple). */
export function sessionEnd(lastSetAt: number | null, now: number): number {
  return lastSetAt !== null && now - lastSetAt > COOL_DOWN_MS ? lastSetAt : now
}

export function sessionMinutes(startedAt: number, endedAt: number): number {
  return Math.max(1, Math.round((endedAt - startedAt) / 60_000))
}

/** Lit un nombre saisi à la française (« 22,5 ») comme à l'anglaise (« 22.5 »). */
export function parseNumber(text: string): number | null {
  const value = parseFloat(text.trim().replace(',', '.'))
  return Number.isFinite(value) ? value : null
}

/**
 * Regroupe les séries validées par exercice. Un exercice présent plusieurs fois dans la séance garde
 * toutes ses séries. Le total compte les séries avec une charge et vaut `null` s'il n'y en a aucune.
 */
export function summarizeSets(pages: WorkoutPage[], slots: Record<string, SetSlot[]>) {
  const sets: Record<string, NonNullable<SetSlot>[]> = {}
  let totalSets = 0
  let totalKg = 0
  const rows = pages.flatMap((page) =>
    page.type === 'exercise' ? page.items.map((item) => ({ rowKey: item.rowKey, name: item.row.exercise })) : [],
  )
  const moved = movedRowKeys(pages, slots).map((rowKey) => ({ rowKey, name: exerciseName(rowKey) }))
  for (const { rowKey, name } of [...rows, ...moved]) {
    const done = (slots[rowKey] ?? []).filter((slot): slot is SetDraft => Boolean(slot))
    if (done.length === 0) continue
    sets[name] = [...(sets[name] ?? []), ...done]
    totalSets += done.length
    for (const slot of done) totalKg += (parseNumber(slot.load) ?? 0) * (parseNumber(slot.reps) ?? 0)
  }
  return { sets, totalSets, totalKg: totalKg > 0 ? Math.round(totalKg * 100) / 100 : null }
}

/** Série enregistrée : le serveur renvoie `null` pour un champ laissé vide. */
export interface LoggedSet {
  load: string | null
  reps: string | null
  note: string | null
}

export interface LastPerformance {
  exercise: string
  performedAt: string
  sets: LoggedSet[]
}

/** Dernière performance connue, y compris dans les séances pas encore envoyées au serveur. */
export function findLastPerformance(
  exercise: string,
  synced: LastPerformance[],
  queued: { performedAt: string; sets: Record<string, LoggedSet[]> }[],
): LastPerformance | null {
  // « A1 Squat » dans un circuit et « Squat » seul : le même exercice.
  const plain = (name: string) => exerciseCode(name).name.toLowerCase()
  const wanted = plain(exercise)
  const pending = queued.flatMap((log) =>
    Object.entries(log.sets).map(([name, sets]) => ({ exercise: name, performedAt: log.performedAt, sets })),
  )
  return [...synced, ...pending]
    .filter((item) => plain(item.exercise) === wanted)
    .reduce<LastPerformance | null>(
      (latest, item) => (!latest || Date.parse(item.performedAt) > Date.parse(latest.performedAt) ? item : latest),
      null,
    )
}

/** Ajoute « kg » à un nombre seul et laisse tel quel un texte comme « 60 kg » ou « poids du corps ». */
export function formatLoad(load: string | null): string {
  const text = (load ?? '').trim()
  return /^\d+(?:[.,]\d+)?$/.test(text) ? `${text} kg` : text
}

/** « 3 séries de 8–10 répétitions », « 3 séries de 40 s ». */
export function formatPlan(row: Pick<ProgramExerciseRow, 'sets' | 'reps'>): string {
  const sets = row.sets.trim()
  const reps = row.reps.trim()
  const count = /^\d+$/.test(sets) ? `${sets} ${Number(sets) > 1 ? 'séries' : 'série'}` : sets
  const target = /^\d+(\s*[–-]\s*\d+)?$/.test(reps) ? `${reps} répétitions` : reps
  return [count, target].filter(Boolean).join(' de ')
}

/** « 90 s » devient « Repos : 90 s ». Vide pour un tiret. */
export function formatRest(rest: string): string {
  const text = rest.trim()
  if (!/[\p{L}\p{N}]/u.test(text)) return ''
  return /repos|récup/i.test(text) ? text : `Repos : ${text}`
}

/** Traduit le RIR (répétitions gardées en réserve) pour le client. */
export function effortAdvice(rir: string): string {
  const text = rir.trim()
  const range = /^(\d+)(?:\s*(?:[–-]|à)\s*(\d+))?$/.exec(text)
  if (!range) return text ? `Répétitions à garder en réserve : ${text}` : ''
  const [, low, high] = range
  if (!high && Number(low) === 0) return 'Aucune répétition en réserve : arrêtez-vous dès que vous ne pouvez plus en faire une propre.'
  if (high && Number(low) === 0) return `Gardez ${high} répétition${Number(high) > 1 ? 's' : ''} en réserve au maximum : arrêtez-vous juste avant de ne plus pouvoir en faire une propre.`
  const count = high ? `${low} à ${high}` : low
  const plural = Number(high ?? low) > 1 ? 's' : ''
  return `Gardez ${count} répétition${plural} en réserve : arrêtez-vous quand vous pourriez encore en faire ${count}.`
}

export function formatSet(set: LoggedSet): string {
  const load = formatLoad(set.load)
  const reps = (set.reps ?? '').trim()
  if (load) return `${load} × ${reps || '—'}`
  return /^\d+$/.test(reps) ? `${reps} ${Number(reps) > 1 ? 'répétitions' : 'répétition'}` : reps || '—'
}

/** Lien de vidéo utilisable, ou `null`. Seules les adresses web sont acceptées. */
export function videoLink(url: string): string | null {
  const text = url.trim()
  if (!text || /\s/.test(text)) return null
  try {
    const parsed = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`)
    const web = parsed.protocol === 'https:' || parsed.protocol === 'http:'
    return web && parsed.hostname.includes('.') ? parsed.href : null
  } catch {
    return null
  }
}

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { appendSessions, copySchedule, newSessionId, nextSessionLabel, plannedDays, removeSession, renameSession } from '../src/lib/sessions.ts'

const row = { exercise: 'Squat', sets: '4', reps: '6', rir: '2', rest: '2 min', load: '100', note: 'Genou', videoUrl: '' }
const session = (id: string, label: string) => ({
  id,
  label,
  subtitle: '',
  blocks: [
    { title: 'Force', isText: false, rows: [{ ...row }] },
    { title: 'Notes', isText: true, lines: ['Échauffement'] },
  ],
})

test('duplique une séance sans la lier à l’original', () => {
  const original = [session('A', 'Jambes')]
  const result = appendSessions(original, [original[0]], { keepPersonal: true })
  assert.deepEqual(
    result.map((item) => item.label),
    ['Jambes', 'Jambes (copie)'],
  )
  assert.equal(result[0].id, 'A')
  assert.notEqual(result[1].id, 'A')
  assert.equal(result[1].blocks[0].rows?.[0].load, '100')
  result[1].blocks[0].rows![0].load = '80'
  assert.equal(original[0].blocks[0].rows?.[0].load, '100')
})

test('vide les charges et les notes en copiant depuis un autre client', () => {
  const source = [session('A', 'Jambes'), session('B', 'Dos')]
  const result = appendSessions([session('A', 'Pecs')], source, { keepPersonal: false })
  assert.deepEqual(
    result.map((item) => item.label),
    ['Pecs', 'Jambes', 'Dos'],
  )
  const copied = result[1].blocks[0].rows![0]
  assert.equal(copied.exercise, 'Squat')
  assert.equal(copied.load, '')
  assert.equal(copied.note, '')
  assert.deepEqual(result[1].blocks[1].lines, ['Échauffement'])
  assert.equal(source[0].blocks[0].rows?.[0].load, '100')
})

test('donne toujours un nom et un identifiant uniques', () => {
  const one = [session('A', 'Jambes')]
  const three = appendSessions(one, [one[0], one[0]], { keepPersonal: true })
  assert.equal(three[2].label, 'Jambes (copie 2)')
  const many = Array.from({ length: 30 }, () => one[0])
  const ids = appendSessions([], many, { keepPersonal: true }).map((item) => item.id)
  assert.equal(new Set(ids).size, 30)
  assert.notEqual(newSessionId(), newSessionId())
  assert.equal(nextSessionLabel([]), 'Séance A')
  assert.equal(nextSessionLabel([session('x', 'Séance A'), session('y', 'Séance C')]), 'Séance B')
})

const planned = (description: string, sessionId?: string) => ({ day: 'Lundi', description, color: '', ...(sessionId ? { sessionId } : {}) })

test('le planning copié désigne les séances copiées, même renommées', () => {
  const source = [session('A', 'Jambes'), session('B', 'Dos')]
  const result = appendSessions([session('A', 'Jambes')], source, { keepPersonal: false })
  const schedule = copySchedule([planned('Jambes'), planned('Dos, 45 min', 'B'), planned('Repos'), planned('Ancienne', 'Z')], source, result)
  assert.deepEqual(
    schedule.map((item) => [item.description, item.sessionId]),
    [['Jambes (copie)', result[1].id], ['Dos, 45 min', result[2].id], ['Repos', undefined], ['Ancienne', undefined]],
  )
})

test('renommer une séance garde les jours prévus, la supprimer ne laisse pas de lien mort', () => {
  const plan = { sessions: [session('A', 'Jambes'), session('B', 'Dos')], phases: [], weeklySchedule: [planned('Jambes'), planned('Dos', 'B')] }
  const renamed = { ...plan, ...renameSession(plan, 'A', 'Bas du corps') }
  assert.deepEqual(renamed.weeklySchedule[0], { day: 'Lundi', description: 'Bas du corps', color: '', sessionId: 'A' })
  assert.deepEqual(plannedDays(renamed, 'A'), ['lundi'])
  const removed = removeSession(renamed, 'A')
  assert.deepEqual(removed.sessions.map((item) => item.id), ['B'])
  assert.deepEqual(removed.weeklySchedule.map((item) => item.sessionId), [undefined, 'B'])
})

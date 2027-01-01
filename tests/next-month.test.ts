import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ProgramSession, WorkoutLog } from '../src/api/coachApi.ts'
import { applyProposals, nextMonthProposals, weekSummaries } from '../src/lib/next-month.ts'

const now = new Date('2027-02-10T12:00:00')
const plan = (row: object): ProgramSession[] => [
  { id: 'a', label: 'Séance A', subtitle: '', blocks: [{ title: '', subtitle: '', isText: false, rows: [{ exercise: 'Squat', sets: '2', reps: '8-10', rir: '2', rest: '', load: '40', note: '', videoUrl: '', ...row }] }] } as ProgramSession,
]
const log = (day: string, reps: string, load: string, more: object = {}): WorkoutLog =>
  ({ id: 1, performedAt: `2027-${day}T10:00:00Z`, sessionId: 'a', sessionLabel: 'Séance A', sets: { Squat: [{ reps, load, note: '' }, { reps, load, note: '' }] }, rating: 3, painPresent: false, painZone: null, ...more }) as unknown as WorkoutLog
const two = (reps: string, load: string, more = {}) => [log('02-08', reps, load, more), log('02-04', reps, load)]
const ask = (row: object, logs: WorkoutLog[], more: object = {}) => {
  const [{ kind, change }] = nextMonthProposals({ sessions: plan(row), logs, messages: [], healthAllowed: true, now, ...more })
  return [kind, change]
}

test('augmente seulement quand le haut de la fourchette est tenu deux fois', () => {
  assert.deepEqual(ask({}, two('10', '40')), ['load', { load: '42,5' }])
  assert.deepEqual(ask({ load: '12' }, two('10', '12')), ['load', { load: '13' }])
  assert.deepEqual(ask({ load: '4' }, two('10', '4')), ['reps', { reps: '10-12' }])
  assert.deepEqual(ask({ load: '', reps: '12' }, two('12', '')), ['reps', { reps: '14' }])
  assert.deepEqual(ask({ load: '', reps: '20' }, two('20', '')), ['keep', null])
  assert.deepEqual(ask({}, two('9', '40')), ['keep', null])
  assert.deepEqual(ask({}, two('10', '35')), ['keep', null])
  assert.deepEqual(ask({ sets: '3' }, two('10', '40')), ['keep', null])
  assert.deepEqual(ask({}, [log('02-08', '10', '40')]), ['keep', null])
})

test('rien n’augmente au moindre doute', () => {
  assert.deepEqual(ask({}, two('10', '40', { painPresent: null })), ['keep', null])
  assert.deepEqual(ask({}, two('10', '40', { painPresent: true })), ['keep', null])
  assert.deepEqual(ask({}, two('10', '40', { rating: 1 })), ['keep', null])
  assert.deepEqual(ask({}, two('10', '40'), { healthAllowed: false }), ['keep', null])
  assert.deepEqual(ask({ reps: 'max' }, two('10', '40')), ['keep', null])
  assert.deepEqual(ask({}, two('10', 'barre + 10')), ['keep', null])
  const discomfort = { kind: 'discomfort', exercise: 'Squat', data: { zone: 'Genou' }, createdAt: '2027-02-08T10:00:00Z' }
  assert.deepEqual(ask({}, two('10', '40'), { messages: [discomfort] }), ['replace', null])
  assert.deepEqual(ask({}, two('10', '40'), { messages: [{ ...discomfort, exercise: 'Curl' }] }), ['keep', null])
})

test('allège après un arrêt ou un objectif manqué deux fois', () => {
  assert.deepEqual(ask({}, two('6', '40')), ['lighter', { load: '36' }])
  assert.deepEqual(ask({}, [log('01-20', '10', '40'), log('01-18', '10', '40')]), ['lighter', { load: '36' }])
  assert.deepEqual(ask({}, [log('01-06', '10', '40'), log('01-04', '10', '40')]), ['lighter', { load: '32' }])
  assert.deepEqual(ask({}, [log('02-08', '10', '40'), log('01-20', '10', '40')]), ['keep', null])
  // Jamais au-dessus de la charge prévue.
  assert.deepEqual(ask({}, [log('01-20', '10', '50')]), ['lighter', { load: '36' }])
  assert.deepEqual(ask({}, two('6', '50')), ['keep', null])
  assert.deepEqual(ask({ load: '' }, two('4', '')), ['lighter', null])
})

test('compare à ce qui était prévu ce jour-là', () => {
  const planned = [{ exercise: 'A1 Squat', sets: '2', reps: '8-10', load: '40', rir: '2' }]
  const logs = two('10', '40').map((item) => ({ ...item, planned }))
  assert.deepEqual(ask({ exercise: 'B1 Squat' }, logs), ['load', { load: '42,5' }])
  assert.deepEqual(ask({ load: '30' }, logs), ['keep', null])
  assert.deepEqual(ask({ reps: '12-15' }, logs), ['keep', null])
  assert.deepEqual(ask({ load: '30' }, two('10', '40')), ['keep', null])
  assert.deepEqual(ask({ reps: '12-8' }, two('8', '40')), ['keep', null])
  assert.deepEqual(ask({ exercise: 'Squat assisté' }, logs.map((item) => ({ ...item, planned: null, sets: { 'Squat assisté': item.sets.Squat } }))), ['keep', null])
})

test('tient compte de la fatigue, du ressenti et de l’accord santé', () => {
  const checkin = { kind: 'checkin', exercise: null, data: { energy: 3, difficulty: 'hard', pain: false }, createdAt: '2027-02-07T10:00:00Z' }
  assert.deepEqual(ask({}, two('10', '40'), { messages: [checkin] }), ['keep', null])
  assert.deepEqual(ask({}, two('10', '40', { rating: null })), ['keep', null])
  const sore = two('10', '40', { painPresent: true, painZone: 'Genou droit (Squat)' })
  assert.deepEqual(ask({}, sore), ['replace', null])
  // Accord absent : la prudence reste, sans rien dire de la gêne enregistrée.
  const [{ kind, reason }] = nextMonthProposals({ sessions: plan({}), logs: sore, messages: [], healthAllowed: false, now })
  assert.equal(kind, 'keep')
  assert.doesNotMatch(reason, /gêne|douleur/i)
})

test('n’applique que les lignes acceptées', () => {
  const sessions = plan({})
  const proposals = nextMonthProposals({ sessions, logs: two('10', '40'), messages: [], healthAllowed: true, now })
  assert.equal(applyProposals(sessions, proposals)[0].blocks[0].rows?.[0].load, '42,5')
  assert.equal(applyProposals(sessions, [])[0].blocks[0].rows?.[0].load, '40')
})

test('résume les semaines depuis la première séance', () => {
  const weeks = weekSummaries(two('10', '40', { painPresent: true, painZone: 'Genou' }), [], now)
  assert.deepEqual(weeks.map(({ done, pain }) => [done, pain]), [[1, ['Genou']], [1, []]])
})

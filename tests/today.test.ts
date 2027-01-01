import assert from 'node:assert/strict'
import { test } from 'node:test'
import { currentWeek, dayIndexes, matchSession, latestPerformed, mergePerformed, suggestSession } from '../src/lib/today.ts'

const sessions = [
  { id: 'A', label: 'Haut du corps' },
  { id: 'B', label: 'Bas du corps' },
]
const plan = (...rows: [string, string][]) => rows.map(([day, description]) => ({ day, description, color: '' }))
const schedule = plan(['Lundi', 'Haut du corps'], ['Jeudi', 'Bas du corps'])
/** Semaine du lundi 4 janvier 2027. */
const day = (date: number, hour = 12) => new Date(2027, 0, date, hour)
const did = (sessionLabel: string | null, date: number) => ({ sessionLabel, performedAt: day(date).toISOString() })
const suggest = (rows: typeof schedule, performed: ReturnType<typeof did>[], now: Date) => suggestSession(rows, sessions, performed, now)

test('lit les jours écrits librement par le coach', () => {
  assert.deepEqual(dayIndexes('Lundi'), [0])
  assert.deepEqual(dayIndexes('mar. et Ven'), [1, 4])
  assert.deepEqual(dayIndexes('Lundi / jeudi'), [0, 3])
  assert.deepEqual(dayIndexes('Du lundi au mercredi'), [0, 1, 2])
  assert.deepEqual(dayIndexes('Lundi au mercredi et samedi'), [0, 1, 2, 5])
  assert.deepEqual(dayIndexes('Samedi au lundi'), [0, 5, 6])
  assert.deepEqual(dayIndexes('Tous les jours'), [0, 1, 2, 3, 4, 5, 6])
  assert.deepEqual(dayIndexes('Jour 1'), [])
  assert.deepEqual(dayIndexes('Marche'), [])
})

test('reconnaît la séance dans la description, le nom le plus long en premier', () => {
  const list = [{ id: '1', label: 'Jambes' }, { id: '2', label: 'Jambes lourdes' }, { id: '3', label: 'A' }]
  assert.equal(matchSession('JAMBES LOURDES, 45 min', list)?.id, '2')
  assert.equal(matchSession('Repos à la maison', list), null)
  assert.equal(matchSession('a', list)?.id, '3')
})

test('ouvre sur la séance du jour', () => {
  const result = suggest(schedule, [], day(7))
  assert.equal(result?.sessionId, 'B')
  assert.equal(result?.kind, 'today')
})

test('propose la prochaine séance un jour de repos, ou quand celle du jour est faite', () => {
  const rest = suggest(schedule, [did('Haut du corps', 4)], day(5))
  assert.deepEqual([rest?.sessionId, rest?.kind, rest?.date?.getDate()], ['B', 'next', 7])
  const done = suggest(schedule, [did('Haut du corps', 4), did('Bas du corps', 7)], day(7, 20))
  assert.deepEqual([done?.sessionId, done?.kind, done?.date?.getDate()], ['A', 'next', 11])
})

test('sans planning lisible, propose la séance après la dernière faite', () => {
  assert.equal(suggest([], [did('Haut du corps', 4), did('Bas du corps', 2)], day(7))?.sessionId, 'B')
  assert.equal(suggest(plan(['Jour 1', 'Haut du corps']), [did('Bas du corps', 4)], day(7))?.sessionId, 'A')
  assert.equal(suggest([], [did('Ancienne séance', 4)], day(7))?.kind, 'start')
  assert.equal(suggestSession([], [], [], day(7)), null)
})

test('montre la semaine avec les séances faites le jour prévu, rattrapées ou en plus', () => {
  const week = currentWeek(schedule, sessions, [did('Haut du corps', 5), did('Bas du corps', 7), did('Course', 9), did('Haut du corps', 2)], day(9))
  assert.deepEqual(
    week?.map((row) => [row.date.getDate(), row.text, row.doneAt?.getDate() ?? null]),
    [[4, 'Haut du corps', 5], [7, 'Bas du corps', 7], [9, 'Course', 9]],
  )
  assert.equal(currentWeek(plan(['Lundi', 'Haut du corps'], ['Jour 2', 'Bas du corps']), sessions, [], day(4)), null)
})

test('le dimanche appartient à la semaine commencée le lundi', () => {
  assert.equal(currentWeek(schedule, sessions, [], day(10, 23))?.[0].date.getDate(), 4)
})

test('ne compte pas deux fois une séance déjà reçue par le serveur', () => {
  const server = { sessionLabel: 'Haut du corps', performedAt: '2027-01-04T10:00:00.000000Z' }
  const device = { sessionLabel: 'Haut du corps', performedAt: '2027-01-04T10:00:00.532Z' }
  assert.equal(mergePerformed([server], [device]).length, 1)
})

test('une séance avancée à la veille n’est pas reproposée le lendemain, même d’une semaine à l’autre', () => {
  // Dimanche 10 : séance du lundi 11 faite en avance.
  const performed = [did('Haut du corps', 4), did('Bas du corps', 7), did('Haut du corps', 10)]
  for (const now of [day(10, 20), day(11)]) {
    const result = suggest(schedule, performed, now)
    assert.deepEqual([result?.sessionId, result?.date?.getDate()], ['B', 14])
  }
  assert.equal(currentWeek(schedule, sessions, performed, day(11))?.[0].doneAt?.getDate(), 10)
})

test('une séance prévue deux jours de suite reste proposée chaque jour', () => {
  const daily = plan(['Tous les jours', 'Haut du corps'])
  assert.equal(suggest(daily, [did('Haut du corps', 4)], day(5))?.kind, 'today')
})

test('garde les 20 dernières séances, la plus récente d’abord', () => {
  const all = Array.from({ length: 25 }, (_, index) => did('Haut du corps', index + 1))
  const kept = latestPerformed(all.slice(0, 12), all.slice(10))
  assert.equal(kept.length, 20)
  assert.equal(kept[0].performedAt, all[24].performedAt)
})

test('une séance renommée reste faite, et le planning suit la séance choisie', () => {
  const linked = [{ day: 'Lundi', description: 'Grosse séance', color: '', sessionId: 'B' }]
  const done = { sessionId: 'B', sessionLabel: 'Ancien nom', performedAt: day(4).toISOString() }
  assert.equal(currentWeek(linked, sessions, [], day(4))?.[0].sessionId, 'B')
  assert.equal(currentWeek(linked, sessions, [done], day(5))?.[0].doneAt?.getDate(), 4)
  // Identifiant inconnu : le nom sert encore, pour les séances d'avant ce changement.
  assert.equal(currentWeek(schedule, sessions, [{ ...did('Haut du corps', 4), sessionId: 'Z' }], day(5))?.[0].doneAt?.getDate(), 4)
})

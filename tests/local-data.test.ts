import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findExpired, sendLogs, withoutMeasures, type QueuedLog } from '../src/lib/local-data.ts'

const log = (clientUuid: string, owner = '1', performedAt = '2026-12-30T10:00:00Z') => ({ clientUuid, owner, performedAt }) as QueuedLog

/** Joue l'envoi avec un serveur simulé : une réponse par séance (200, un code d'erreur, ou null sans réseau). */
async function play(logs: QueuedLog[], replies: Record<string, number | null>, ownerAfter: Record<string, string> = {}) {
  let owner = '1'
  const sent: string[] = []
  const removed: string[] = []
  const refused: string[] = []
  await sendLogs({
    logs,
    currentOwner: () => owner,
    send: async (entry) => {
      assert.ok(!('owner' in entry) && !('refused' in entry))
      sent.push(entry.clientUuid)
      owner = ownerAfter[entry.clientUuid] ?? owner
      const status = replies[entry.clientUuid]
      if (status === null) throw new Error('réseau')
      if (status !== 200) throw { response: { status } }
    },
    remove: async (id) => removed.push(id),
    markRefused: async (item) => refused.push(item.clientUuid),
  })
  return { sent, removed, refused }
}

test('une séance refusée ne bloque pas la suivante et reste sur l’appareil', async () => {
  assert.deepEqual(await play([log('a'), log('b')], { a: 422, b: 200 }), { sent: ['a', 'b'], removed: ['b'], refused: ['a'] })
})

test('une panne du serveur ne supprime rien et laisse essayer la suivante', async () => {
  assert.deepEqual(await play([log('a'), log('b')], { a: 500, b: 200 }), { sent: ['a', 'b'], removed: ['b'], refused: [] })
})

test('s’arrête sans réseau, connexion coupée ou trop de demandes', async () => {
  for (const status of [null, 401, 429]) {
    assert.deepEqual(await play([log('a'), log('b')], { a: status, b: 200 }), { sent: ['a'], removed: [], refused: [] })
  }
})

test('n’envoie jamais une séance avec la connexion d’un autre client', async () => {
  assert.deepEqual((await play([log('a', '2')], { a: 200 })).sent, [])
  assert.deepEqual((await play([log('a'), log('b')], { a: 200, b: 200 }, { a: '2' })).sent, ['a'])
})

test('efface après 30 jours, sauf les séances en attente du client connecté', () => {
  const now = Date.parse('2026-12-30T12:00:00Z')
  const old = '2026-11-20T10:00:00Z'
  const recent = '2026-12-20T10:00:00Z'
  const data = {
    programs: [{ key: '1', cachedAt: recent }, { key: '2', cachedAt: recent }, { key: '3', cachedAt: old }],
    progress: [{ key: '1', savedAt: old }, { key: '2', savedAt: recent }],
    logs: [log('a', '1', old), log('b', '2', old), log('c', '2', recent)],
  }
  assert.deepEqual(findExpired(data, '1', now), { cuts: {}, programs: ['2', '3'], progress: ['1'], logs: ['b'] })
  // Personne n'est connecté : seul l'âge compte.
  assert.deepEqual(findExpired(data, '', now), { cuts: {}, programs: ['3'], progress: ['1'], logs: ['a', 'b'] })
})

test('une connexion coupée laisse 30 jours au client pour revenir envoyer ses séances', () => {
  const day = 24 * 60 * 60 * 1000
  const now = Date.parse('2026-12-30T10:00:00Z')
  const old = { programs: [], progress: [], logs: [log('a', '1', '2026-09-20T10:00:00Z'), log('b', '2', '2026-09-20T10:00:00Z')] }
  // Réouverture sans être connecté, ou connexion d'un autre client.
  assert.deepEqual(findExpired(old, '', now, { 1: now - 29 * day }), { cuts: { 1: now - 29 * day }, programs: [], progress: [], logs: ['b'] })
  assert.deepEqual(findExpired(old, '2', now, { 1: now - 29 * day }).logs, [])
  assert.deepEqual(findExpired(old, '', now, { 1: now - 31 * day }), { cuts: {}, programs: [], progress: [], logs: ['a', 'b'] })
  // Reconnecté : la coupure est oubliée, ses séances restent jusqu'à l'envoi.
  assert.deepEqual(findExpired(old, '1', now, { 1: now }), { cuts: {}, programs: [], progress: [], logs: ['b'] })
})

test('sans accord santé, ni mesures ni cibles de la journée type sur l’appareil', () => {
  const program = { measureLog: { metrics: [] }, nutrition: { macros: { kcal: 2000 }, exampleDay: 'masse', exampleDayNeeds: { kcal: 2550, protein: 135 } } }
  const waiting = withoutMeasures(program, false)
  assert.deepEqual(waiting, { measureLog: null, nutrition: { macros: { kcal: 2000 }, exampleDay: 'masse', exampleDayNeeds: null, week: null } })
  assert.deepEqual(withoutMeasures(program, true).nutrition, { macros: null, exampleDay: null, exampleDayNeeds: null, week: null })
  assert.deepEqual(withoutMeasures({}, true), { measureLog: null })
})

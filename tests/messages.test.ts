import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkinTime, latestExchangeFirst, messageDetails, messageTitle } from '../src/lib/messages.ts'
import { videoEmbed } from '../src/lib/video-embed.ts'
import { sendLogs } from '../src/lib/local-data.ts'

test('décrit une gêne et un point de la semaine', () => {
  assert.equal(messageTitle({ kind: 'question', exercise: 'Squat' }), 'Question · Squat')
  assert.deepEqual(messageDetails({ kind: 'discomfort', data: { zone: 'genou' } }), ['Zone : genou'])
  assert.deepEqual(messageDetails({ kind: 'checkin', data: { energy: 4, difficulty: 'right', pain: false } }), [
    'Forme : En forme',
    'Séances : Bien dosées',
    'Aucune gêne',
  ])
  assert.deepEqual(messageDetails({ kind: 'reply', data: null }), [])
})

test('montre l’échange le plus récent en haut, chaque réponse sous sa question', () => {
  const message = (id: string) => ({ id, fromCoach: id.startsWith('r') })
  const order = (...ids: string[]) => latestExchangeFirst(ids.map(message)).map(({ id }) => id)
  assert.deepEqual(order('q1', 'r1', 'q2', 'r2', 'r2bis'), ['q2', 'r2', 'r2bis', 'q1', 'r1'])
  assert.deepEqual(order('q1', 'q2'), ['q2', 'q1'])
  assert.deepEqual(order('r0', 'q1'), ['q1', 'r0'])
  assert.deepEqual(order(), [])
})

test('propose le point de la semaine du vendredi au dimanche', () => {
  const days = ['2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10', '2027-01-11']
  assert.deepEqual(days.map((day) => checkinTime(new Date(`${day}T12:00:00`))), [false, true, true, true, false])
})

test('intègre YouTube et Vimeo, laisse les autres sites en lien', () => {
  const id = 'dQw4w9WgXcQ'
  for (const link of [`https://youtu.be/${id}?si=x`, `https://www.youtube.com/watch?v=${id}`, `https://youtube.com/shorts/${id}`]) {
    assert.equal(videoEmbed(link), `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`)
  }
  assert.match(videoEmbed(`https://youtu.be/${id}?t=42`) ?? '', /start=42$/)
  assert.equal(videoEmbed('https://vimeo.com/123456/abcdef1'), 'https://player.vimeo.com/video/123456?dnt=1&h=abcdef1')
  for (const link of ['https://www.instagram.com/reel/x/', 'https://youtube.com/@coach', 'https://youtube.com.pirate.fr/watch?v=dQw4w9WgXcQ', 'x']) {
    assert.equal(videoEmbed(link), null)
  }
})

test('un message refusé car les échanges sont fermés ne bloque pas le suivant', async () => {
  const refused: string[] = []
  const removed: string[] = []
  await sendLogs({
    logs: ['a', 'b'].map((clientUuid) => ({ clientUuid, owner: '1' })),
    currentOwner: () => '1',
    send: async (entry) => {
      if (entry.clientUuid === 'a') throw { response: { status: 403 } }
    },
    remove: async (id) => removed.push(id),
    markRefused: async (item) => refused.push(item.clientUuid),
  })
  assert.deepEqual([refused, removed], [['a'], ['b']])
})

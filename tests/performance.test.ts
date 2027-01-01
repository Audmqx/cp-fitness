import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findLastPerformance, formatLoad, formatSet, videoLink } from '../src/lib/workout.ts'

const done = (load: string, reps: string) => ({ load, reps, note: '' })

test('affiche une charge et une série lisibles', () => {
  assert.equal(formatLoad('60'), '60 kg')
  assert.equal(formatLoad('60 kg'), '60 kg')
  assert.equal(formatLoad('poids du corps'), 'poids du corps')
  assert.equal(formatSet(done('22,5', '10')), '22,5 kg × 10')
  assert.equal(formatSet({ load: null, reps: '12', note: null }), '12 répétitions')
  assert.equal(formatSet(done('', '30 sec')), '30 sec')
})

test("n'accepte que des liens web pour les vidéos", () => {
  assert.equal(videoLink('youtu.be/abc'), 'https://youtu.be/abc')
  assert.equal(videoLink('https://youtu.be/abc'), 'https://youtu.be/abc')
  assert.equal(videoLink('javascript:alert(1)'), null)
  assert.equal(videoLink('à filmer'), null)
  assert.equal(videoLink(''), null)
})

test('retrouve la dernière performance, même pas encore envoyée', () => {
  const synced = [{ exercise: 'Squat', performedAt: '2026-01-10T10:00:00.000000Z', sets: [done('60', '8')] }]
  const queued = [{ performedAt: '2026-01-12T10:00:00.000Z', sets: { Squat: [done('65', '8')] } }]

  assert.equal(findLastPerformance('squat ', synced, [])?.sets[0].load, '60')
  assert.equal(findLastPerformance('Squat', synced, queued)?.sets[0].load, '65')
  assert.equal(findLastPerformance('Tirage', synced, queued), null)
})

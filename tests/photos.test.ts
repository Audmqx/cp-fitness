import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comparedPhotos, daysSinceLastSeries, isoDay, outputSize, type ProgressPhoto } from '../src/lib/photos.ts'

const photos: ProgressPhoto[] = [
  { id: 1, view: 'front', takenOn: '2027-01-02' },
  { id: 2, view: 'back', takenOn: '2027-01-02' },
  { id: 3, view: 'front', takenOn: '2027-02-01' },
  { id: 4, view: 'front', takenOn: '2027-03-01' },
]

test('compare la première et la dernière photo, ou celles choisies', () => {
  assert.deepEqual(comparedPhotos(photos, 'front').map(({ id }) => id), [1, 4])
  assert.deepEqual(comparedPhotos(photos, 'front', 3).map(({ id }) => id), [3, 4])
  // Un choix fait dans une autre vue, ou une photo supprimée, ne compte pas.
  assert.deepEqual(comparedPhotos(photos, 'front', 2, 99).map(({ id }) => id), [1, 4])
  assert.deepEqual(comparedPhotos(photos, 'back').map(({ id }) => id), [2])
  assert.deepEqual(comparedPhotos(photos, 'side'), [])
})

test('compte les jours depuis la série précédente', () => {
  assert.equal(daysSinceLastSeries(photos, '2027-03-05'), 4)
  assert.equal(daysSinceLastSeries(photos, '2027-01-02'), null)
})

test('réduit l’image et coupe le haut sans la déformer', () => {
  assert.deepEqual(outputSize(3000, 4000, 0), { top: 0, kept: 4000, width: 1200, height: 1600 })
  assert.deepEqual(outputSize(3000, 4000, 25), { top: 1000, kept: 3000, width: 1600, height: 1600 })
  assert.deepEqual(outputSize(800, 600, 0), { top: 0, kept: 600, width: 800, height: 600 })
})

test('garde la date de l’appareil juste après minuit', () => {
  assert.equal(isoDay(new Date(2027, 0, 2, 0, 15)), '2027-01-02')
})

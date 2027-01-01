import assert from 'node:assert/strict'
import { test } from 'node:test'
import { IN_PERSON, ONLINE } from '../src/lib/offers.ts'

const euros = (text: string) => [...text.matchAll(/(\d+)\u00a0€/g)].map((match) => Number(match[1]))

test('le prix par séance affiché correspond au carnet de 10', () => {
  const [solo, duo, group] = IN_PERSON.map((offer) => euros(offer.secondPrice ?? ''))
  assert.equal(solo[0] / 10, solo[1])
  assert.equal(duo[0] / 10 / 2, duo[1])
  assert.equal(group[0] / 10, group[1])
})

test('le prix des mois suivants est le même sur l’accueil et sur la page des tarifs', () => {
  for (const offer of ONLINE) assert.ok(offer.nextMonth && offer.secondPrice?.includes(offer.nextMonth))
})

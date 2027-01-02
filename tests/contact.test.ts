import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bilanMessage, emailHref, EMPTY_REQUEST, whatsappHref } from '../src/lib/contact.ts'

test('le message reprend les réponses et garde l’essentiel à compléter', () => {
  const message = bilanMessage({ ...EMPTY_REQUEST, goal: 'prendre du muscle', city: ' Nice ' })
  assert.match(message, /^Mon objectif : prendre du muscle$/m)
  assert.match(message, /^Ma ville : Nice$/m)
  assert.match(message, /^Mes disponibilités pour l’appel :$/m)
  assert.doesNotMatch(message, /Ma situation/)
})

test('le numéro de téléphone n’est demandé que par e-mail', () => {
  assert.doesNotMatch(bilanMessage(EMPTY_REQUEST), /numéro/)
  assert.match(bilanMessage(EMPTY_REQUEST, true), /Mon numéro de téléphone/)
})

test('les liens gardent le message entier, caractères spéciaux compris', () => {
  const message = 'Ma ville : Èze & Nice ?'
  assert.equal(new URL(whatsappHref(message)).searchParams.get('text'), message)
  assert.match(whatsappHref(message), /^https:\/\/wa\.me\/33\d{9}\?/)
  assert.equal(new URL(emailHref('Mon bilan offert', message)).searchParams.get('body'), message)
})

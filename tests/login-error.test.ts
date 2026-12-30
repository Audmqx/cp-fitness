import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { CONNECTION_ERROR, loginErrorMessage, SERVER_ERROR } from '../src/lib/api-errors.ts'

function answered(status: number, headers: Record<string, string> = {}) {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig
  return new AxiosError('', '', config, null, { status, headers, data: null, statusText: '', config })
}

test('explique pourquoi une connexion échoue', () => {
  assert.equal(loginErrorMessage(answered(422)), 'Identifiants incorrects.')
  assert.equal(loginErrorMessage(answered(429, { 'retry-after': '40' })), 'Trop d’essais. Patientez 1 minute, puis réessayez.')
  assert.equal(loginErrorMessage(answered(429, { 'retry-after': '1830' })), 'Trop d’essais. Patientez 31 minutes, puis réessayez.')
  assert.equal(loginErrorMessage(answered(429)), 'Trop d’essais. Patientez 1 minute, puis réessayez.')
  assert.equal(loginErrorMessage(answered(500)), SERVER_ERROR)
  assert.equal(loginErrorMessage(new AxiosError('Network Error')), CONNECTION_ERROR)
})

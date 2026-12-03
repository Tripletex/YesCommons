import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  generateAccountNumber,
  getBankRegistryEntryByAccountNumber,
  validateAccountNumber,
} from '../src/services/kontonr'

test('a known valid account number passes and is linked to its bank', () => {
  assert.equal(validateAccountNumber('86011117947'), true)
  assert.equal(
    getBankRegistryEntryByAccountNumber('86011117947').bic,
    'DABANO22'
  )
})

test('generated account numbers validate and use the asked bank identifier', () => {
  for (let i = 0; i < 200; i++) {
    const acc = generateAccountNumber('1503')
    assert.match(acc.number, /^1503\d{7}$/)
    assert.equal(validateAccountNumber(acc.number), true)
  }
})

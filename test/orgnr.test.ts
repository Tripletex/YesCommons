import { test } from 'node:test'
import assert from 'node:assert/strict'
import orgnr from '../src/services/orgnr'
import { validateKid_mod11 } from '../src/services/kid'

test('generated organisation numbers have 9 digits, no leading zero and a valid check digit', () => {
  for (let i = 0; i < 500; i++) {
    const n = orgnr()
    assert.match(n, /^[1-9]\d{8}$/)
    assert.equal(validateKid_mod11(n), true, n)
  }
})

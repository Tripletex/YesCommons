import { test } from 'node:test'
import assert from 'node:assert/strict'
import postnummer from '../src/services/postal'

test('postcodes in a range and in the single-code table are found', () => {
  assert.equal(postnummer(150), 'OSLO')
  assert.equal(postnummer(9960), 'KIBERG')
})

test('an unknown postcode gives undefined', () => {
  assert.equal(postnummer(9999), undefined)
})

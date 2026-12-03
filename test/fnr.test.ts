import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateFnr, validateFnr } from '../src/services/fnr'
import { FNRType, Gender } from '../src/types/types'
import { validateAndCreateBirthday } from '../src/lib/fnr/birthdate'

test('every generated number type validates', () => {
  for (const type of [FNRType.fnr, FNRType.d, FNRType.h, FNRType.fh]) {
    for (let i = 0; i < 5000; i++) {
      const n = generateFnr(Gender.female, type)
      assert.equal(n.length, 11, `${type} ${n}`)
      assert.equal(validateFnr(n).success, true, `${type} ${n}`)
    }
  }
})

test('a number with a wrong control digit fails', () => {
  assert.equal(validateFnr('01019812346').success, false)
})

test('a number of the wrong length fails', () => {
  assert.equal(validateFnr('0101981234').success, false)
})

test('29 February stays 29 February in a leap year', () => {
  // Regression: the day was checked without the year and moved to 30 February.
  assert.equal(validateAndCreateBirthday(29, 2, 2000), '29022000')
  assert.equal(validateAndCreateBirthday(31, 2, 2001), '28022001')
  assert.equal(validateAndCreateBirthday(31, 4, 2001), '30042001')
})

test('a number born 29 February 2000 validates', () => {
  // Regression: the two-digit year 00 was read as "no year", so 29.02.00 was rejected.
  assert.equal(validateFnr('29020090462').success, true)
})

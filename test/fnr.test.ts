import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateFnr, validateFnr } from '../src/services/fnr'
import { FNRType, Gender } from '../src/types/types'

test('every generated number type validates', () => {
  for (const type of [FNRType.fnr, FNRType.d, FNRType.h, FNRType.fh]) {
    for (let i = 0; i < 200; i++) {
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

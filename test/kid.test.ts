import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Modulo } from '../src/types/types'
import {
  generateKid,
  validateKid,
  generateKidMod10,
  generateKidMod11,
  validateKid_mod10,
  validateKid_mod11,
} from '../src/services/kid'

test('MOD10 KID numbers that are known to be valid pass', () => {
  for (const kid of ['18', '1234567897', '2345676']) {
    assert.equal(validateKid_mod10(kid), true, kid)
  }
})

test('MOD10 KID numbers whose check digit is 0 pass', () => {
  // Regression: the check used to compute 10 instead of 0 here, so one in ten
  // generated MOD10 numbers failed validation.
  for (const kid of ['1040', '1180', '1230']) {
    assert.equal(validateKid_mod10(kid), true, kid)
  }
})

test('KID numbers with other characters than digits fail', () => {
  assert.equal(validateKid_mod10('12a4'), false)
  assert.equal(validateKid_mod11('12a45'), false)
  assert.equal(validateKid_mod11('1-345'), false)
})

test('MOD10 KID numbers with a wrong check digit fail', () => {
  assert.equal(validateKid_mod10('1234567890'), false)
  assert.equal(validateKid_mod10('19'), false)
})

test('MOD11 KID numbers that are known to be valid pass', () => {
  for (const kid of ['12345678903', '123456785', '0000000000']) {
    assert.equal(validateKid_mod11(kid), true, kid)
  }
})

test('generated KID numbers have the asked length and validate', () => {
  for (let i = 0; i < 500; i++) {
    const kid10 = generateKidMod10('123', 10)
    assert.equal(kid10.length, 10)
    assert.ok(kid10.startsWith('123'))
    assert.equal(validateKid_mod10(kid10), true, kid10)
    const kid11 = generateKidMod11('', 12)
    assert.equal(kid11.length, 12)
    assert.equal(validateKid_mod11(kid11), true, kid11)
  }
})

test('KID generation rejects a base as long as the KID', () => {
  assert.throws(() => generateKidMod10('12345', 5))
  assert.throws(() => generateKidMod11('', 26))
})

test('generateKid gives a random length when none is asked, and keeps the base', () => {
  const lengths = new Set<number>()
  for (let i = 0; i < 500; i++) {
    const kid = generateKid(Modulo.mod10, { base: '4242' })
    assert.ok(
      kid && kid.startsWith('4242') && kid.length > 4 && kid.length <= 25,
      String(kid)
    )
    assert.equal(validateKid(kid!, Modulo.mod10), true, String(kid))
    lengths.add(kid!.length)
  }
  assert.ok(lengths.size > 5)
})

test('generateKid avoids a "-" MOD11 check digit unless told otherwise', () => {
  for (let i = 0; i < 500; i++) {
    const kid = generateKid(Modulo.mod11, { length: 10 })
    assert.ok(
      kid && !kid.endsWith('-') && validateKid(kid, Modulo.mod11),
      String(kid)
    )
  }
})

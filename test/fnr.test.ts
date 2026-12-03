import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  centuryOf,
  controlDigitsOrNull,
  generateDnumber,
  generateFHnumber,
  generateFnr,
  generateHnumber,
  generateClassicFnr,
  generateSyntheticFnr,
  parseFnr,
  validateFnr,
} from '../src/services/fnr'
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

test('synthetic numbers parse back to the asked kind, date and gender', () => {
  for (let i = 0; i < 2000; i++) {
    const type = i % 2 ? 'dnr' : 'fnr'
    const gender = i % 3 ? Gender.male : Gender.female
    const s = generateSyntheticFnr({ type, gender })
    const info = parseFnr(s.number)
    assert.equal(info.valid, true, s.number)
    if (!info.valid) continue
    assert.equal(info.kind, type, s.number)
    assert.equal(info.synthetic, true, s.number)
    assert.equal(info.birthDate, s.birthDate, s.number)
    assert.equal(info.gender, gender, s.number)
    assert.ok(+s.number.slice(2, 4) > 80, s.number)
  }
})

test('a synthetic number keeps a given date of birth, including 29 February', () => {
  for (const birthDate of ['2000-02-29', '1900-01-01', '1985-12-31']) {
    const s = generateSyntheticFnr({ birthDate })
    assert.equal(s.birthDate, birthDate)
    const info = parseFnr(s.number)
    assert.ok(info.valid && info.birthDate === birthDate, s.number)
  }
})

test('a synthetic number refuses dates that do not exist or are out of range', () => {
  for (const birthDate of [
    '2001-02-29',
    '1899-12-31',
    '2999-01-01',
    '1985-13-01',
    'x',
  ]) {
    assert.throws(
      () => generateSyntheticFnr({ birthDate }),
      RangeError,
      birthDate
    )
  }
})

test('classic numbers parse back to the asked kind, date and gender, not synthetic', () => {
  const kinds = ['fnr', 'dnr', 'hnr'] as const
  for (let i = 0; i < 3000; i++) {
    const type = kinds[i % 3]
    const gender = i % 2 ? Gender.male : Gender.female
    const c = generateClassicFnr({ type, gender })
    const info = parseFnr(c.number)
    assert.equal(info.valid, true, c.number)
    if (!info.valid) continue
    assert.equal(info.kind, type, c.number)
    assert.equal(info.synthetic, false, c.number)
    assert.equal(info.birthDate, c.birthDate, c.number)
    assert.equal(info.gender, gender, c.number)
  }
})

test('a classic FH-number starts with 8 or 9 and has no date of birth', () => {
  for (let i = 0; i < 500; i++) {
    const c = generateClassicFnr({ type: 'fhnr', birthDate: '1985-01-01' })
    assert.match(c.number, /^[89]\d{10}$/)
    assert.equal(c.birthDate, undefined)
    const info = parseFnr(c.number)
    assert.ok(info.valid && info.kind === 'fhnr', c.number)
  }
})

test('a classic number keeps a given date of birth and refuses a bad one', () => {
  const c = generateClassicFnr({ type: 'hnr', birthDate: '2000-02-29' })
  const info = parseFnr(c.number)
  assert.ok(info.valid && info.birthDate === '2000-02-29', c.number)
  assert.throws(
    () => generateClassicFnr({ birthDate: '2001-02-29' }),
    RangeError
  )
})

test('parseFnr reads each kind of number', () => {
  const d = parseFnr(generateDnumber(Gender.male))
  assert.ok(
    d.valid && d.kind === 'dnr' && !d.synthetic && d.gender === Gender.male
  )
  const h = parseFnr(generateHnumber(Gender.female))
  assert.ok(h.valid && h.kind === 'hnr' && h.gender === Gender.female)
  const fh = parseFnr(generateFHnumber())
  assert.ok(fh.valid && fh.kind === 'fhnr' && fh.birthDate === undefined)
  assert.deepEqual(parseFnr('29020090462'), {
    valid: true,
    number: '29020090462',
    kind: 'fnr',
    synthetic: false,
    birthDate: '2000-02-29',
    gender: Gender.female,
  })
})

test('parseFnr gives the reason a number is invalid', () => {
  assert.equal(parseFnr('123').valid, false)
  const wrong = parseFnr('29020090463')
  assert.ok(
    !wrong.valid &&
      wrong.reason === 'control-digits' &&
      wrong.expectedControlDigits === '62'
  )
  // 31 April: the control digits are right but the date does not exist.
  const base = '310485' + '123'
  const control = controlDigitsOrNull(base)
  if (control) {
    const info = parseFnr(base + control)
    assert.ok(!info.valid && info.reason === 'birth-date')
  }
})

test('centuryOf follows the individual-number ranges', () => {
  assert.equal(centuryOf(85, 123), 1900)
  assert.equal(centuryOf(60, 600), 1800)
  assert.equal(centuryOf(5, 600), 2000)
  assert.equal(centuryOf(85, 950), 1900)
  assert.equal(centuryOf(45, 800), null)
})

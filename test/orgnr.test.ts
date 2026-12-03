import { test } from 'node:test'
import assert from 'node:assert/strict'
import orgnr, {
  brregState,
  generateFreeOrgnr,
  generateRealOrgnr,
  generateSyntheticOrgnr,
  isSyntheticOrgnr,
  lookupOrgnr,
  validateOrgnr,
} from '../src/services/orgnr'
import { fakeFetch } from './fake-fetch'
import { validateKid_mod11 } from '../src/services/kid'

test('generated organisation numbers have 9 digits, no leading zero and a valid check digit', () => {
  for (let i = 0; i < 500; i++) {
    const n = orgnr()
    assert.match(n, /^[1-9]\d{8}$/)
    assert.equal(validateKid_mod11(n), true, n)
  }
})

test('real organisation numbers start with 8 or 9, synthetic ones with 2 or 3', () => {
  for (let i = 0; i < 500; i++) {
    const real = generateRealOrgnr()
    const synthetic = generateSyntheticOrgnr()
    assert.match(real, /^[89]\d{8}$/)
    assert.match(synthetic, /^[23]\d{8}$/)
    assert.ok(validateOrgnr(real) && validateOrgnr(synthetic), real + synthetic)
    assert.equal(isSyntheticOrgnr(real), false, real)
    assert.equal(isSyntheticOrgnr(synthetic), true, synthetic)
  }
})

test('isSyntheticOrgnr needs a valid number and ignores spaces', () => {
  const n = generateSyntheticOrgnr()
  assert.equal(
    isSyntheticOrgnr(`${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`),
    true
  )
  const wrong = n.slice(0, 8) + ((+n[8] + 1) % 10)
  assert.equal(isSyntheticOrgnr(wrong), false)
})

const BRREG = 'https://data.brreg.no/enhetsregisteret/api'

test('validateOrgnr checks length and check digit and ignores spaces', () => {
  assert.equal(validateOrgnr('123 456 785'), true)
  assert.equal(validateOrgnr('123456784'), false)
  assert.equal(validateOrgnr('12345678'), false)
})

test('lookupOrgnr tells units, sub-units, deleted and free numbers apart', async () => {
  const { fetch, calls } = fakeFetch({
    [`${BRREG}/enheter/923609016`]: [
      200,
      {
        navn: 'EQUINOR ASA',
        organisasjonsform: { beskrivelse: 'Allmennaksjeselskap' },
      },
    ],
    [`${BRREG}/underenheter/973152351`]: [200, { navn: 'EQUINOR ASA AVD' }],
    [`${BRREG}/enheter/123456785`]: [410, { slettedato: '2020-01-01' }],
  })
  assert.equal((await lookupOrgnr('923 609 016', fetch)).status, 'main')
  assert.equal((await lookupOrgnr('973152351', fetch)).status, 'sub')
  assert.equal((await lookupOrgnr('123456785', fetch)).status, 'deleted')
  assert.equal((await lookupOrgnr('111111111', fetch)).status, 'free')
  assert.deepEqual(calls.slice(0, 3), [
    `${BRREG}/enheter/923609016`,
    `${BRREG}/enheter/973152351`,
    `${BRREG}/underenheter/973152351`,
  ])
})

test('lookupOrgnr rejects on an unexpected status', async () => {
  const { fetch } = fakeFetch({ [`${BRREG}/enheter/123456785`]: [500] })
  await assert.rejects(lookupOrgnr('123456785', fetch))
})

test('brregState reads the status fields', () => {
  assert.equal(brregState({}), 'active')
  assert.equal(brregState({ konkurs: true }), 'bankrupt')
  assert.equal(brregState({ underAvvikling: true }), 'winding-up')
  assert.equal(
    brregState({ underTvangsavviklingEllerTvangsopplosning: true }),
    'forced-winding-up'
  )
  assert.equal(brregState({ slettedato: '2020-01-01' }), 'deleted')
})

test('generateFreeOrgnr returns a number Brønnøysund does not know', async () => {
  const { fetch, calls } = fakeFetch({})
  const r = await generateFreeOrgnr(fetch)
  assert.equal(r.checked, true)
  assert.equal(validateOrgnr(r.orgnr), true)
  assert.match(r.orgnr, /^[89]/)
  assert.equal(calls.length, 2)
})

test('generateFreeOrgnr marks the number unchecked when Brønnøysund is down', async () => {
  const r = await generateFreeOrgnr(async () => {
    throw new Error('offline')
  })
  assert.equal(r.checked, false)
  assert.equal(validateOrgnr(r.orgnr), true)
})

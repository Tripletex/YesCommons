import { test } from 'node:test'
import assert from 'node:assert/strict'
import postnummer from '../src/services/postal'
import { lookupPostalCode } from '../src/services/postalLookup'
import { fakeFetch } from './fake-fetch'

test('postcodes in a range and in the single-code table are found', () => {
  assert.equal(postnummer(150), 'OSLO')
  assert.equal(postnummer(9960), 'KIBERG')
})

test('place names keep Æ, Ø and Å', () => {
  // Regression: the generator read Bring's Windows-1252 file as UTF-8, which stored "�".
  assert.equal(postnummer(1670), 'KRÅKERØY')
  assert.equal(postnummer(4128), 'FLØRLI')
})

test('an unknown postcode gives undefined', () => {
  assert.equal(postnummer(9999), undefined)
})

test("lookupPostalCode reads Bring's answer", async () => {
  const url = (code: string) =>
    `https://fraktguide.bring.no/fraktguide/api/postalCode.json?pnr=${code}&country=NO`
  const { fetch } = fakeFetch({
    [url('1670')]: [200, { valid: true, result: 'KRÅKERØY' }],
    [url('0000')]: [200, { valid: false, result: 'Ugyldig postnummer' }],
    [url('5000')]: [503],
  })
  assert.deepEqual(await lookupPostalCode('1670', fetch), {
    valid: true,
    place: 'KRÅKERØY',
  })
  assert.deepEqual(await lookupPostalCode('0000', fetch), { valid: false })
  await assert.rejects(lookupPostalCode('5000', fetch))
  await assert.rejects(lookupPostalCode('123', fetch))
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as lib from '../src/index'

test('the package entry point exports the whole API', () => {
  for (const name of [
    'generateKid',
    'validateKid',
    'orgnr',
    'validateOrgnr',
    'lookupOrgnr',
    'generateFreeOrgnr',
    'generateRealOrgnr',
    'generateSyntheticOrgnr',
    'isSyntheticOrgnr',
    'generateSyntheticFnr',
    'generateClassicFnr',
    'parseFnr',
    'validateFnr',
    'generateFnr',
    'generateAccountNumber',
    'generateAccountNumberForBank',
    'getBanks',
    'toIban',
    'validateIban',
    'checkAccountNumberOrIban',
    'postnummer',
    'lookupPostalCode',
  ]) {
    assert.equal(
      typeof (lib as Record<string, unknown>)[name],
      'function',
      name
    )
  }
})

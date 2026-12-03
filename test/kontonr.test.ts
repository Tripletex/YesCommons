import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  checkAccountNumberOrIban,
  formatAccountNumber,
  formatIban,
  generateAccountNumberForBank,
  getBanks,
  toIban,
  validateIban,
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

test('toIban and validateIban agree with a published example', () => {
  // The example IBAN of the Norwegian account 8601 11 17947.
  assert.equal(toIban('86011117947'), 'NO9386011117947')
  assert.equal(validateIban('NO93 8601 1117 947'), true)
  assert.equal(validateIban('NO94 8601 1117 947'), false)
  assert.equal(formatIban('NO9386011117947'), 'NO93 8601 1117 947')
  assert.equal(formatAccountNumber('86011117947'), '8601 11 17947')
})

test('every generated account number gives a valid IBAN', () => {
  for (let i = 0; i < 500; i++) {
    assert.equal(validateIban(toIban(generateAccountNumber().number)), true)
  }
})

test('checkAccountNumberOrIban reads both forms and names the bank', () => {
  const acc = checkAccountNumberOrIban('8601.11.17947')
  assert.ok(
    acc.valid &&
      acc.iban === 'NO9386011117947' &&
      acc.bank.bank === 'Danske Bank'
  )
  const iban = checkAccountNumberOrIban('no93 8601 1117 947')
  assert.ok(iban.valid && iban.account === '86011117947')
  assert.deepEqual(checkAccountNumberOrIban('NO9486011117947'), {
    valid: false,
    reason: 'iban-check-digits',
    fromIban: true,
  })
  assert.deepEqual(checkAccountNumberOrIban('86011117948'), {
    valid: false,
    reason: 'account-check-digit',
    fromIban: false,
  })
  assert.deepEqual(checkAccountNumberOrIban('1234'), {
    valid: false,
    reason: 'format',
    fromIban: false,
  })
})

test('validateAccountNumber refuses anything but 11 digits', () => {
  assert.equal(validateAccountNumber('8601111794-'), false)
  assert.equal(validateAccountNumber('860111179470'), false)
})

test('getBanks lists each bank once with all its registry numbers', () => {
  const banks = getBanks()
  const names = banks.map((b) => b.name)
  assert.equal(new Set(names).size, names.length)
  const dnb = banks.find((b) => b.name === 'DNB Bank ASA')
  assert.ok(
    dnb &&
      dnb.registryNumbers.includes('1503') &&
      dnb.registryNumbers.length > 10
  )
  assert.ok(names.every((n) => n === n.trim()))
})

test("generateAccountNumberForBank uses one of that bank's registry numbers", () => {
  const bank = getBanks().find((b) => b.name === 'Danske Bank')!
  for (let i = 0; i < 200; i++) {
    const acc = generateAccountNumberForBank('Danske Bank')
    assert.ok(bank.registryNumbers.includes(acc.number.slice(0, 4)))
    assert.equal(acc.bank, 'Danske Bank')
    assert.equal(validateAccountNumber(acc.number), true)
  }
  assert.throws(() => generateAccountNumberForBank('No Such Bank'))
})

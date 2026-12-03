import { mod11 } from '../lib/mod/mod11'
import { validateKid_mod11 } from './kid'
import bankRegistry from '../data/bankregistry.json'

type RegistryRow = { 'Bank identifier': string; BIC: string; Bank: string }
const registry = bankRegistry as RegistryRow[]

export interface BankRegistryEntry {
  bank: string
  bic: string
  registryNumber: string
}

export interface Bank {
  name: string
  /** The bank's 4-digit registry numbers (the first four digits of its account numbers). */
  registryNumbers: string[]
}

export function generateAccountNumber(
  registryNumber = getRandomRegistryNumber()
): BankRegistryEntry & { number: string } {
  if (!/^\d{4}$/.test(registryNumber))
    throw new Error('A registry number has 4 digits')
  for (;;) {
    const accountNumber = mod11(registryNumber, 11)
    if (accountNumber.endsWith('-')) continue
    const registryEntry = getBankRegistryEntryByAccountNumber(accountNumber)
    return {
      number: accountNumber,
      bic: registryEntry.bic,
      bank: registryEntry.bank,
      registryNumber: registryEntry.registryNumber,
    }
  }
}

/** An account number for a random registry number of the named bank (as {@link getBanks} names it). */
export function generateAccountNumberForBank(bankName: string) {
  const bank = getBanks().find((b) => b.name === bankName)
  if (!bank) throw new Error(`Unknown bank ${bankName}`)
  const registryNumbers = bank.registryNumbers
  return generateAccountNumber(
    registryNumbers[Math.floor(Math.random() * registryNumbers.length)]
  )
}

/** True for 11 digits with a valid MOD11 check digit. */
export function validateAccountNumber(accountNumber: string): boolean {
  return /^\d{11}$/.test(accountNumber) && validateKid_mod11(accountNumber)
}

function getRandomRegistryNumber() {
  return registry[Math.floor(Math.random() * registry.length)][
    'Bank identifier'
  ]
}

export function getBankRegistryEntryByAccountNumber(
  accountNumber: string
): BankRegistryEntry {
  const registryNumber = getRegistryNumber(accountNumber)
  const registryEntry = registry.find(
    (row) => row['Bank identifier'] === registryNumber
  )
  if (!registryEntry) {
    return {
      bank: 'Ukjent',
      bic: 'N/A',
      registryNumber,
    }
  }
  return {
    bank: registryEntry.Bank.trim(),
    bic: registryEntry.BIC,
    registryNumber: registryEntry['Bank identifier'],
  }
}

let banks: Bank[] | null = null

/** Every bank in the bank registry with its registry numbers, sorted by name. */
export function getBanks(): Bank[] {
  if (!banks) {
    const byName = new Map<string, string[]>()
    for (const row of registry) {
      const name = row.Bank.trim()
      byName.set(name, [...(byName.get(name) ?? []), row['Bank identifier']])
    }
    banks = [...byName.entries()]
      .map(([name, registryNumbers]) => ({
        name,
        registryNumbers: registryNumbers.sort(),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'nb'))
  }
  return banks.map((b) => ({ ...b, registryNumbers: [...b.registryNumbers] }))
}

function getRegistryNumber(accountNumber: string) {
  return accountNumber.slice(0, 4)
}

// ── IBAN (ISO 13616): NO + 2 check digits + the 11-digit account number ──────────

function mod97(digits: string): number {
  let r = 0
  for (const ch of digits) r = (r * 10 + Number(ch)) % 97
  return r
}

function ibanDigits(s: string): string {
  return s
    .toUpperCase()
    .replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55))
}

/** The Norwegian IBAN for an 11-digit account number, without spaces. */
export function toIban(accountNumber: string): string {
  if (!/^\d{11}$/.test(accountNumber))
    throw new Error('A Norwegian account number has 11 digits')
  const check = 98 - mod97(ibanDigits(accountNumber + 'NO00'))
  return 'NO' + String(check).padStart(2, '0') + accountNumber
}

/** True when the input (spaces allowed) is NO + 13 digits with valid IBAN check digits. */
export function validateIban(input: string): boolean {
  const iban = input.replace(/\s/g, '').toUpperCase()
  return (
    /^NO\d{13}$/.test(iban) &&
    mod97(ibanDigits(iban.slice(4) + iban.slice(0, 4))) === 1
  )
}

/** The IBAN in groups of four. */
export function formatIban(iban: string): string {
  return iban.replace(/(.{4})/g, '$1 ').trim()
}

/** The account number as 1234 56 78901. */
export function formatAccountNumber(accountNumber: string): string {
  return `${accountNumber.slice(0, 4)} ${accountNumber.slice(4, 6)} ${accountNumber.slice(6)}`
}

export type AccountCheck =
  | {
      valid: true
      account: string
      iban: string
      bank: BankRegistryEntry
    }
  | {
      valid: false
      /**
       * - `format`: neither 11 digits nor NO + 13 digits
       * - `iban-check-digits`: the IBAN's own check digits are wrong
       * - `account-check-digit`: the account number (alone or inside the IBAN) has a wrong check digit
       */
      reason: 'format' | 'iban-check-digits' | 'account-check-digit'
      /** Set when the input was an IBAN. */
      fromIban: boolean
    }

/** Checks an account number or Norwegian IBAN. Spaces and dots are ignored. */
export function checkAccountNumberOrIban(input: string): AccountCheck {
  const raw = input.replace(/[\s.]/g, '').toUpperCase()
  let account: string
  const fromIban = raw.startsWith('NO')
  if (/^NO\d{13}$/.test(raw)) {
    if (!validateIban(raw))
      return { valid: false, reason: 'iban-check-digits', fromIban }
    account = raw.slice(4)
  } else if (/^\d{11}$/.test(raw)) account = raw
  else return { valid: false, reason: 'format', fromIban }
  if (!validateAccountNumber(account))
    return { valid: false, reason: 'account-check-digit', fromIban }
  return {
    valid: true,
    account,
    iban: toIban(account),
    bank: getBankRegistryEntryByAccountNumber(account),
  }
}

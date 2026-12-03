import { MAX_KID_LENGTH, MIN_KID_LENGTH, Modulo } from '../types/types'
import { generateRandomIntInRange } from '../lib/util/numberutil'
import {
  luhn_step2,
  luhn_step3_mod10,
  luhn_step3_mod11,
  luhn_step4,
} from '../lib/mod/modSteps'
import { mod11 } from '../lib/mod/mod11'
import { mod10 } from '../lib/mod/mod10'

// This file gave me a headache, so I re-wrote it.

/**
 * Validates the input before calculating a new kid
 * based on the input and the MOD10-algorithm
 * @see mod10
 *
 * @param base The base of the kid.
 * @param length The total length of the kid.
 * @return kid A new randomly generated kid, based on the MOD10-algorithm.
 *
 * @author Henrik Klev
 * @date 2021-06-05
 */
export const generateKidMod10 = (base: string, length: number) => {
  kidInputValidation(base, length)
  return mod10(base, length)
}

/**
 * Validates the input before calculating a new kid
 * based on the input and the MOD11-algorithm
 * @see mod11
 *
 * @param base The base of the kid.
 * @param length The total length of the kid.
 * @return kid A new randomly generated kid, based on the MOD11-algorithm.
 *
 * @author Henrik Klev
 * @date 2021-06-06
 */
export const generateKidMod11 = (base: string, length: number) => {
  kidInputValidation(base, length)
  return mod11(base, length)
}

/**
 * Checks if a kid is valid based on the MOD10-algorithm.
 * It works similarly to {@link mod10}; except instead of calculating
 * the control digit and appending it, the control digit is calculated
 * and checked to be equal to the control digit in the kid.
 *
 * @param kid The kid to be validated.
 * @return isValidKid <code>true</code> iff valid kid, otherwise <code>false</code>.
 *
 * @author Henrik Klev
 * @date 2021-06-06
 */
export const validateKid_mod10 = (kid: string): boolean => {
  if (kid.length < MIN_KID_LENGTH || kid.length > MAX_KID_LENGTH) return false
  if (!/^\d+$/.test(kid)) return false

  const controlDigit = +kid.slice(-1)
  const restOfKid = kid.substring(0, kid.length - 1)
  const reversed = luhn_step2(restOfKid)
  const weighted = luhn_step3_mod10(reversed)
  const sum = luhn_step4(weighted)
  // A sum that is already a multiple of 10 gives the check digit 0, not 10.
  return (10 - (sum % 10)) % 10 === controlDigit
}

/**
 * Checks if a kid is valid based on the MOD11-algorithm.
 * It works similarly to {@link mod11}; except instead of calculating
 * the control digit and appending it, the control digit is calculated
 * and checked to be equal to the control digit in the kid.
 *
 * @param kid The kid to be validated.
 * @return isValidKid <code>true</code> iff valid kid, otherwise <code>false</code>.
 *
 * @author Henrik Klev
 * @date 2021-06-06
 */
export const validateKid_mod11 = (kid: string): boolean => {
  if (kid.length < MIN_KID_LENGTH || kid.length > MAX_KID_LENGTH) return false
  if (!/^\d+-?$/.test(kid)) return false

  const controlDigit = kid.slice(-1)
  const restOfKid = kid.substring(0, kid.length - 1)
  const reversed = luhn_step2(restOfKid)
  const weighted = luhn_step3_mod11(reversed)
  const sum = luhn_step4(weighted)

  if (controlDigit === '-') return 11 - (sum % 11) === 10
  else if (controlDigit === '0') {
    return 11 - (sum % 11) === 11
  } else return 11 - (sum % 11) === +controlDigit
}

/** {@link validateKid_mod10} or {@link validateKid_mod11}; spaces are ignored. */
export const validateKid = (kid: string, modulo: Modulo): boolean => {
  const n = kid.replace(/\s/g, '')
  return modulo === Modulo.mod11 ? validateKid_mod11(n) : validateKid_mod10(n)
}

export interface KidOptions {
  /** Digits the KID starts with, for example an invoice or customer number. */
  base?: string
  /** The total length, 2 to 25. Random (longer than the base) when not set. */
  length?: number
  /**
   * MOD11 only: draw again when the check digit would be "-", which many banks and systems
   * do not accept. Default true.
   */
  avoidDash?: boolean
}

/**
 * A random KID with a valid MOD10 or MOD11 check digit. Returns null when no number without
 * "-" was found in 30 draws (MOD11, avoidDash and a fixed base that only allows "-").
 */
export const generateKid = (
  modulo: Modulo,
  options: KidOptions = {}
): string | null => {
  const base = (options.base ?? '').replace(/\D/g, '')
  const length =
    options.length ??
    generateRandomIntInRange(
      Math.max(MIN_KID_LENGTH, base.length + 1),
      MAX_KID_LENGTH
    )
  kidInputValidation(base, length)
  if (modulo === Modulo.mod10) return mod10(base, length)
  for (let i = 0; i < 30; i++) {
    const kid = mod11(base, length)
    if (options.avoidDash === false || !kid.endsWith('-')) return kid
  }
  return null
}

const kidInputValidation = (base: string, length: number): void => {
  if (base.length >= length)
    throw new Error(
      'Base-length of kid cannot be greater than, or equal to, total length of kid.'
    )

  if (length < MIN_KID_LENGTH || length > MAX_KID_LENGTH)
    throw new Error(
      `Length of kid must be between ${MIN_KID_LENGTH} and ${MAX_KID_LENGTH}`
    )
}

import { mod11 } from '../lib/mod/mod11'
import { FetchLike } from '../types/types'
import { validateKid_mod11 } from './kid'

/**
 * A random organisation number: 9 digits, not starting with 0, with a valid MOD11 check digit.
 * It may belong to a real business; use {@link generateFreeOrgnr} for one that is not registered.
 */
export default function orgnr(): string {
  for (;;) {
    const n = mod11('', 9)
    if (n[0] !== '0' && !n.endsWith('-')) return n
  }
}

export const generateOrgnr = orgnr

/** True when the input (spaces allowed) is 9 digits with a valid MOD11 check digit. */
export function validateOrgnr(input: string): boolean {
  const n = input.replace(/\s/g, '')
  return /^\d{9}$/.test(n) && validateKid_mod11(n)
}

export const BRREG_API = 'https://data.brreg.no/enhetsregisteret/api'

/** The fields of an Enhetsregisteret unit that the lookup reads. */
export interface BrregEntity {
  navn?: string
  organisasjonsform?: { kode?: string; beskrivelse?: string }
  slettedato?: string
  konkurs?: boolean
  underAvvikling?: boolean
  underTvangsavviklingEllerTvangsopplosning?: boolean
}

/**
 * - `main`: registered as a unit (enhet)
 * - `sub`: registered as a sub-unit (underenhet)
 * - `deleted`: removed from the register (HTTP 410)
 * - `free`: not in the register
 */
export type BrregStatus = 'main' | 'sub' | 'deleted' | 'free'

export interface BrregLookup {
  status: BrregStatus
  entity: BrregEntity
}

/** What a registered unit's fields say about it. */
export type BrregState =
  'active' | 'bankrupt' | 'winding-up' | 'forced-winding-up' | 'deleted'

/**
 * Looks the number up in Brønnøysund's Enhetsregisteret, first as a unit, then as a sub-unit.
 * Rejects when the register cannot be reached or answers with an unexpected status.
 */
export async function lookupOrgnr(
  orgnr: string,
  fetchFn: FetchLike = globalThis.fetch
): Promise<BrregLookup> {
  const n = orgnr.replace(/\s/g, '')
  if (!/^\d{9}$/.test(n)) throw new Error('An organisation number has 9 digits')
  for (const kind of ['enheter', 'underenheter'] as const) {
    const r = await fetchFn(`${BRREG_API}/${kind}/${n}`, {
      headers: { Accept: 'application/json' },
    })
    if (r.status === 200)
      return {
        status: kind === 'enheter' ? 'main' : 'sub',
        entity: (await r.json()) as BrregEntity,
      }
    if (r.status === 410) {
      let entity: BrregEntity = {}
      try {
        entity = (await r.json()) as BrregEntity
      } catch {
        // a 410 may come without a body
      }
      return { status: 'deleted', entity }
    }
    if (r.status !== 404) throw new Error(`Brønnøysund answered ${r.status}`)
  }
  return { status: 'free', entity: {} }
}

export function brregState(entity: BrregEntity): BrregState {
  if (entity.slettedato) return 'deleted'
  if (entity.konkurs) return 'bankrupt'
  if (entity.underTvangsavviklingEllerTvangsopplosning)
    return 'forced-winding-up'
  if (entity.underAvvikling) return 'winding-up'
  return 'active'
}

export interface FreeOrgnr {
  orgnr: string
  /** False when Brønnøysund could not be reached, or every attempt was taken: the number may be in use. */
  checked: boolean
}

/**
 * A random organisation number that Brønnøysund knows neither as a unit nor as a sub-unit today.
 * A number that is free today can still be given out later.
 */
export async function generateFreeOrgnr(
  fetchFn: FetchLike = globalThis.fetch,
  attempts = 6
): Promise<FreeOrgnr> {
  for (let i = 0; i < attempts; i++) {
    const n = orgnr()
    try {
      if ((await lookupOrgnr(n, fetchFn)).status === 'free')
        return { orgnr: n, checked: true }
    } catch {
      return { orgnr: n, checked: false }
    }
  }
  return { orgnr: orgnr(), checked: false }
}

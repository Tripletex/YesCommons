import { FetchLike } from '../types/types'

export const BRING_POSTAL_CODE_API =
  'https://fraktguide.bring.no/fraktguide/api/postalCode.json'

export interface PostalCodeLookup {
  valid: boolean
  /** The postal place, for example OSLO. Set when valid. */
  place?: string
}

/**
 * Looks a Norwegian postcode up live at Bring. Rejects when Bring cannot be reached.
 * For an offline lookup in the table bundled with the library, use the default export of
 * ./postal (it is updated by hand and may be out of date).
 */
export async function lookupPostalCode(
  postalCode: string,
  fetchFn: FetchLike = globalThis.fetch
): Promise<PostalCodeLookup> {
  if (!/^\d{4}$/.test(postalCode))
    throw new Error('A Norwegian postcode has 4 digits')
  const r = await fetchFn(
    `${BRING_POSTAL_CODE_API}?pnr=${postalCode}&country=NO`
  )
  if (r.status !== 200) throw new Error(`Bring answered ${r.status}`)
  const body = (await r.json()) as { valid?: boolean; result?: string }
  return body.valid
    ? { valid: true, place: String(body.result ?? '') }
    : { valid: false }
}

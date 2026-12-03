export const MIN_KID_LENGTH = 2
export const MAX_KID_LENGTH = 25
export const FNR_LENGTH = 11

export type ValidateFnrWrapper = {
  success: boolean
  msg: string
  fnr: string
}

export enum FNRType {
  fnr = 'fnr',
  d = 'dnr',
  h = 'hnr',
  fh = 'fhnr',
}

export enum Gender {
  female = 'female',
  male = 'male',
}

export enum Modulo {
  mod10 = 'mod10',
  mod11 = 'mod11',
}

/**
 * The part of the Fetch API the online lookups use. The global `fetch` of browsers and of
 * Node 18+ fits; tests can pass a fake.
 */
export type FetchLike = (
  url: string,
  init?: { headers?: Record<string, string> }
) => Promise<{ status: number; json(): Promise<unknown> }>

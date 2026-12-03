import { FetchLike } from '../src/types/types'

/** A fetch that answers from a table of URL -> [status, body] and records the URLs asked for. */
export function fakeFetch(table: Record<string, [number, unknown?]>) {
  const calls: string[] = []
  const fetch: FetchLike = async (url) => {
    calls.push(url)
    const [status, body] = table[url] ?? [404]
    return { status, json: async () => body }
  }
  return { fetch, calls }
}

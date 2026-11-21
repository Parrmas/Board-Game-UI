export type GameSearchParams = { page: number; name: string }

export function parseGameSearchParams(search: string): GameSearchParams {
  const params = new URLSearchParams(search)
  const pageValue = params.get('page')
  const page = pageValue && /^[1-9]\d*$/.test(pageValue) ? Number(pageValue) : 1
  return { page: Number.isSafeInteger(page) ? page : 1, name: (params.get('name') ?? '').slice(0, 100) }
}

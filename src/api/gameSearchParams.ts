export type GameFilters = {
  min_players?: number
  max_players?: number
  min_playtime?: number
  max_playtime?: number
  min_rating?: number
  max_rating?: number
  min_complexity?: number
  max_complexity?: number
  categories?: number[]
  mechanics?: number[]
  designers?: number[]
  publishers?: number[]
}

export type FilterRange = { min: number; max: number }
export type FilterBounds = { playtime: FilterRange; rating: FilterRange; complexity: FilterRange }
export type GameSearchParams = { page: number; name: string; filters: GameFilters }

const rangeKeys = ['min_playtime', 'max_playtime', 'min_rating', 'max_rating', 'min_complexity', 'max_complexity'] as const
const idKeys = ['categories', 'mechanics', 'designers', 'publishers'] as const
const numericKeys = ['min_players', 'max_players', ...rangeKeys] as const

function positiveInteger(value: string | null): number | undefined {
  if (!value || !/^\d+$/.test(value)) return undefined
  const number = Number(value)
  return Number.isSafeInteger(number) && number >= 0 ? number : undefined
}

function finiteNumber(value: string | null): number | undefined {
  if (!value || !/^\d+(?:\.\d+)?$/.test(value)) return undefined
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : undefined
}

export function roundRangeBounds(range: FilterRange): FilterRange {
  return { min: Math.floor(range.min * 10) / 10, max: Math.ceil(range.max * 10) / 10 }
}

export function parseGameSearchParams(search: string): GameSearchParams {
  const params = new URLSearchParams(search)
  const pageValue = params.get('page')
  const page = pageValue && /^[1-9]\d*$/.test(pageValue) ? Number(pageValue) : 1
  const filters: GameFilters = {}
  for (const key of numericKeys) {
    const value = key === 'min_players' || key === 'max_players'
      ? positiveInteger(params.get(key))
      : finiteNumber(params.get(key))
    if (value !== undefined) filters[key] = value
  }
  for (const key of idKeys) {
    const ids = [...new Set((params.get(key) ?? '').split(',').map(positiveInteger).filter((id): id is number => id !== undefined))]
    if (ids.length) filters[key] = ids
  }
  return { page: Number.isSafeInteger(page) ? page : 1, name: (params.get('name') ?? '').slice(0, 100), filters }
}

export function serializeGameSearchParams(search: GameSearchParams, bounds?: FilterBounds): string {
  const params = new URLSearchParams()
  if (search.page > 1) params.set('page', String(search.page))
  const name = search.name.trim()
  if (name) params.set('name', name.slice(0, 100))
  for (const key of ['min_players', 'max_players'] as const) {
    const value = search.filters[key]
    if (value !== undefined) params.set(key, String(value))
  }
  const ranges: Array<{ keys: readonly [typeof rangeKeys[number], typeof rangeKeys[number]]; bounds?: FilterRange }> = [
    { keys: ['min_playtime', 'max_playtime'], bounds: bounds?.playtime },
    { keys: ['min_rating', 'max_rating'], bounds: bounds?.rating },
    { keys: ['min_complexity', 'max_complexity'], bounds: bounds?.complexity },
  ]
  for (const { keys, bounds: rangeBounds } of ranges) {
    const [minKey, maxKey] = keys
    const min = search.filters[minKey]
    const max = search.filters[maxKey]
    if (min !== undefined && (!rangeBounds || min !== rangeBounds.min)) params.set(minKey, String(min))
    if (max !== undefined && (!rangeBounds || max !== rangeBounds.max)) params.set(maxKey, String(max))
  }
  for (const key of idKeys) {
    const ids = search.filters[key]
    if (ids?.length) params.set(key, [...new Set(ids)].join(','))
  }
  return params.toString()
}

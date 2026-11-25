import { apiRequest } from './client'
import type { GameFilters } from './gameSearchParams'

export type Game = {
  bgg_id: number
  name: string
  image_url: string | null
  min_players: number | null
  max_players: number | null
  playing_time: number | null
  year_published: number | null
}

export type GameDetail = Game & {
  description: string | null
  thumbnail_url: string | null
  min_playtime: number | null
  max_playtime: number | null
  min_age: number | null
  average_rating: number | null
  complexity_weight: number | null
  categories: ReferenceItem[]
  mechanics: ReferenceItem[]
  designers: ReferenceItem[]
  publishers: ReferenceItem[]
}

export type GameListResponse = { data: Game[] }
export type GameListParams = { page: number; name: string; limit: number; filters?: GameFilters }
export type FilterOptions = {
  players: { min: number; max: number }
  playtime: { min: number; max: number }
  rating: { min: number; max: number }
  complexity: { min: number; max: number }
}

function makeGameParams(name: string, filters: GameFilters = {}) {
  const params = new URLSearchParams()
  const normalizedName = name.trim()
  if (normalizedName) params.set('name', normalizedName)
  for (const key of ['min_players', 'max_players', 'min_playtime', 'max_playtime', 'min_rating', 'max_rating', 'min_complexity', 'max_complexity'] as const) {
    const value = filters[key]
    if (value !== undefined) params.set(key, String(value))
  }
  for (const key of ['categories', 'mechanics', 'designers', 'publishers'] as const) {
    const ids = filters[key]
    if (ids?.length) params.set(key, ids.join(','))
  }
  return params
}

export function getGames({ page, name, limit, filters = {} }: GameListParams): Promise<GameListResponse> {
  const params = new URLSearchParams({ limit: String(limit), page: String(page) })
  for (const [key, value] of makeGameParams(name, filters)) params.set(key, value)
  return apiRequest(`/games/list?${params.toString()}`)
}

export function getGame(id: number): Promise<{ data: GameDetail[] }> {
  return apiRequest(`/games/get/${id}`)
}

export function getGameCount(name: string, filters: GameFilters = {}): Promise<{ total: number }> {
  const params = makeGameParams(name, filters)
  const query = params.size ? `?${params.toString()}` : ''
  return apiRequest(`/games/count${query}`)
}

export function getFilterOptions(): Promise<FilterOptions> {
  return apiRequest('/games/filter-options')
}

export type ReferenceKind = 'categories' | 'mechanics' | 'designers' | 'publishers'
export type ReferenceItem = { bgg_id: number; name: string }
type ReferenceList = { data: ReferenceItem[] }

export function searchReferences(kind: ReferenceKind, name: string): Promise<ReferenceList> {
  const params = new URLSearchParams({ limit: '20', page: '1' })
  const normalizedName = name.trim().slice(0, 100)
  if (normalizedName) params.set('name', normalizedName)
  return apiRequest(`/${kind}/list?${params.toString()}`)
}

export function getReferences(kind: ReferenceKind, ids: number[]): Promise<ReferenceList> {
  if (!ids.length) return Promise.resolve({ data: [] })
  return apiRequest(`/${kind}/get/${ids.join(',')}`)
}

import { apiRequest } from './client'

export type Game = {
  bgg_id: number
  name: string
  image_url: string | null
  min_players: number | null
  max_players: number | null
  playing_time: number | null
  year_published: number | null
}

export type GameListResponse = { data: Game[] }

export type GameListParams = { page: number; name: string; limit: number }

function addName(params: URLSearchParams, name: string) {
  const normalizedName = name.trim()
  if (normalizedName) params.set('name', normalizedName)
}

export function getGames({ page, name, limit }: GameListParams): Promise<GameListResponse> {
  const params = new URLSearchParams({ limit: String(limit), page: String(page) })
  addName(params, name)
  return apiRequest(`/games/list?${params.toString()}`)
}

export function getGameCount(name: string): Promise<{ total: number }> {
  const params = new URLSearchParams()
  addName(params, name)
  const query = params.size ? `?${params.toString()}` : ''
  return apiRequest(`/games/count${query}`)
}

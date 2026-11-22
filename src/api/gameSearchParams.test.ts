import { describe, expect, it } from 'vitest'
import { parseGameSearchParams, roundRangeBounds, serializeGameSearchParams, type GameFilters } from './gameSearchParams'

const bounds = {
  playtime: { min: 1, max: 240 },
  rating: { min: 1, max: 10 },
  complexity: { min: 1, max: 5 },
}

describe('game search filters and URL parameters', () => {
  it('defaults missing and invalid values and omits empty filters', () => {
    expect(parseGameSearchParams('?name=&categories=')).toEqual({ page: 1, name: '', filters: {} })
    expect(serializeGameSearchParams({ page: 1, name: '', filters: {} }, bounds)).toBe('')
  })

  it('round trips scalar and comma-separated id filters', () => {
    const filters: GameFilters = {
      min_players: 3, max_players: 3, min_playtime: 30, max_playtime: 90,
      min_rating: 6, max_rating: 9, min_complexity: 2, max_complexity: 4,
      categories: [12, 45], mechanics: [8], designers: [91], publishers: [33, 34],
    }
    const query = serializeGameSearchParams({ page: 2, name: 'Azul', filters }, bounds)
    expect(query).toContain('page=2')
    expect(parseGameSearchParams(`?${query}`)).toEqual({ page: 2, name: 'Azul', filters })
  })

  it('does not send ranges that remain at their full option bounds', () => {
    const filters: GameFilters = { min_playtime: 1, max_playtime: 240, min_rating: 1, max_rating: 10, min_complexity: 1, max_complexity: 5 }
    expect(serializeGameSearchParams({ page: 1, name: '', filters }, bounds)).toBe('')
  })

  it('omits an unchanged full range and includes a partly moved range', () => {
    expect(serializeGameSearchParams({ page: 1, name: '', filters: { min_rating: 1, max_rating: 10 } }, bounds)).toBe('')
    expect(serializeGameSearchParams({ page: 1, name: '', filters: { min_rating: 4, max_rating: 10 } }, bounds)).toBe('min_rating=4')
  })

  it('rounds rating and complexity bounds outward so edge games remain included', () => {
    const rating = roundRangeBounds({ min: 6.26, max: 8.84 })
    const complexity = roundRangeBounds({ min: 1.21, max: 3.91 })
    expect(rating).toEqual({ min: 6.2, max: 8.9 })
    expect(complexity).toEqual({ min: 1.2, max: 4 })
    expect(rating.min).toBeLessThanOrEqual(6.26)
    expect(rating.max).toBeGreaterThanOrEqual(8.84)
    expect(complexity.min).toBeLessThanOrEqual(1.21)
    expect(complexity.max).toBeGreaterThanOrEqual(3.91)
    const roundedBounds = { ...bounds, rating }
    expect(serializeGameSearchParams({ page: 1, name: '', filters: { min_rating: rating.min, max_rating: rating.max } }, roundedBounds)).toBe('')
  })

  it('parses legacy page and name values while capping name length', () => {
    expect(parseGameSearchParams('?page=3&name=forest+shuffle')).toMatchObject({ page: 3, name: 'forest shuffle' })
    expect(parseGameSearchParams(`?name=${'a'.repeat(105)}`).name).toHaveLength(100)
  })
})

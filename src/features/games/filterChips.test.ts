import { describe, expect, it } from 'vitest'
import { filterChips } from './filterChips'
import { formatGameCount } from './gameCountLabel'

const options = {
  players: { min: 1, max: 10 },
  playtime: { min: 10, max: 300 },
  rating: { min: 1, max: 10 },
  complexity: { min: 1, max: 5 },
}

describe('active filter chip labels', () => {
  it('merges two-sided ranges and formats rating tenths', () => {
    expect(filterChips({ min_playtime: 60, max_playtime: 120, min_rating: 7, max_rating: 9 }, options).map(({ label }) => label)).toEqual([
      'Time: 60-120 min', 'Rating: 7.0-9.0',
    ])
  })

  it('formats one-sided ranges', () => {
    expect(filterChips({ min_playtime: 60, max_rating: 9 }, options).map(({ label }) => label)).toEqual([
      'Time: 60+ min', 'Rating: up to 9.0',
    ])
  })

  it('uses resolved reference names and falls back to ids when a name is missing', () => {
    const chips = filterChips({ categories: [12, 13] }, options, {
      categories: { status: 'success', names: { 12: 'Economic', 13: '' } },
    })
    expect(chips[0]?.label).toBe('Category: Economic, 13')
  })

  it('shows a neutral loading placeholder for unresolved reference names', () => {
    expect(filterChips({ mechanics: [42] }, options)[0]?.label).toBe('Mechanic: Loading…')
  })
})

describe('game count copy', () => {
  it('pluralizes active-filter results as requested', () => {
    expect(formatGameCount(1, true)).toBe('1 game matches')
    expect(formatGameCount(4, true)).toBe('4 games match')
    expect(formatGameCount(0, true)).toBe('0 games match')
  })

  it('uses library copy only when no filters are active', () => {
    expect(formatGameCount(4, false)).toBe('4 games in the library')
  })
})

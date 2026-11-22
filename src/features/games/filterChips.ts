import type { FilterOptions, ReferenceKind } from '../../api/games'
import type { GameFilters } from '../../api/gameSearchParams'
import { roundRangeBounds } from '../../api/gameSearchParams'

export const referenceKinds = [
  { key: 'categories', label: 'Category' },
  { key: 'mechanics', label: 'Mechanic' },
  { key: 'designers', label: 'Designer' },
  { key: 'publishers', label: 'Publisher' },
] as const

export type ReferenceChipNames = Partial<Record<ReferenceKind, {
  status: 'pending' | 'success' | 'error'
  names: Record<number, string>
}>>

export type FilterChip = { key: keyof GameFilters; label: string }

export function filterChips(filters: GameFilters, options?: FilterOptions, references: ReferenceChipNames = {}): FilterChip[] {
  const chips: FilterChip[] = []
  if (filters.min_players !== undefined) {
    chips.push({ key: 'min_players', label: `Players: ${filters.min_players}` })
  }
  const ratingBounds = options && roundRangeBounds(options.rating)
  const complexityBounds = options && roundRangeBounds(options.complexity)
  appendRange(chips, filters.min_playtime, filters.max_playtime, options?.playtime.min, options?.playtime.max, 'min_playtime', 'Time', ' min')
  appendRange(chips, filters.min_rating, filters.max_rating, ratingBounds?.min, ratingBounds?.max, 'min_rating', 'Rating', '', 1)
  appendRange(chips, filters.min_complexity, filters.max_complexity, complexityBounds?.min, complexityBounds?.max, 'min_complexity', 'Complexity', '', 1)

  for (const { key, label } of referenceKinds) {
    const ids = filters[key]
    if (!ids?.length) continue
    const lookup = references[key]
    const value = !lookup || lookup.status === 'pending'
      ? 'Loading…'
      : ids.map((id) => lookup?.names[id] || String(id)).join(', ')
    chips.push({ key, label: `${label}: ${value}` })
  }
  return chips
}

function appendRange(
  chips: FilterChip[], minValue: number | undefined, maxValue: number | undefined,
  lowerBound: number | undefined, upperBound: number | undefined,
  key: keyof GameFilters, label: string, unit: string, decimals?: number,
) {
  const min = minValue !== undefined && minValue !== lowerBound ? minValue : undefined
  const max = maxValue !== undefined && maxValue !== upperBound ? maxValue : undefined
  if (min === undefined && max === undefined) return
  const format = (value: number) => decimals === undefined ? String(value) : value.toFixed(decimals)
  const range = min !== undefined && max !== undefined
    ? `${format(min)}-${format(max)}${unit}`
    : min !== undefined
      ? `${format(min)}+${unit}`
      : `up to ${format(max!)}${unit}`
  chips.push({ key, label: `${label}: ${range}` })
}

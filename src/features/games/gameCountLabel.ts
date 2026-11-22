export function formatGameCount(count: number, hasFilters: boolean): string {
  if (!hasFilters) return `${count.toLocaleString()} ${count === 1 ? 'game' : 'games'} in the library`
  if (count === 1) return '1 game matches'
  return `${count.toLocaleString()} games match`
}

export function parseRangeDraft(draft: string): number | undefined {
  const normalized = draft.trim().replace(',', '.')
  if (!normalized || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return undefined
  const value = Number(normalized)
  return Number.isFinite(value) ? value : undefined
}

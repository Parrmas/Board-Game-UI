const keySteps: Record<string, number> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
  PageDown: -10,
  PageUp: 10,
}

export function getSliderKeyboardValue(key: string, value: number, step: number, min: number, max: number): number | undefined {
  let next: number
  if (key === 'Home') next = min
  else if (key === 'End') next = max
  else if (key in keySteps) next = value + keySteps[key]! * step
  else return undefined
  return Number(Math.min(max, Math.max(min, next)).toFixed(10))
}

import { describe, expect, it } from 'vitest'
import { getSliderKeyboardValue } from './sliderKeyboard'

describe('dual range slider keyboard steps', () => {
  it('moves by one step with arrow keys and ten steps with page keys', () => {
    expect(getSliderKeyboardValue('ArrowLeft', 5, 0.1, 1, 9)).toBe(4.9)
    expect(getSliderKeyboardValue('ArrowDown', 5, 0.1, 1, 9)).toBe(4.9)
    expect(getSliderKeyboardValue('ArrowRight', 5, 0.1, 1, 9)).toBe(5.1)
    expect(getSliderKeyboardValue('ArrowUp', 5, 0.1, 1, 9)).toBe(5.1)
    expect(getSliderKeyboardValue('PageDown', 5, 0.1, 1, 9)).toBe(4)
    expect(getSliderKeyboardValue('PageUp', 5, 0.1, 1, 9)).toBe(6)
  })

  it('moves to bounds with Home and End and never crosses the other thumb', () => {
    expect(getSliderKeyboardValue('Home', 50, 1, 10, 40)).toBe(10)
    expect(getSliderKeyboardValue('End', 20, 1, 10, 40)).toBe(40)
    expect(getSliderKeyboardValue('End', 39, 1, 10, 39)).toBe(39)
    expect(getSliderKeyboardValue('PageUp', 35, 1, 10, 39)).toBe(39)
  })
})

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { RangeNumberInput } from './RangeNumberInput'
import { parseRangeDraft } from './rangeDraft'

afterEach(cleanup)

function renderInput(value = 1, bound = 1, otherValue = 10, side: 'min' | 'max' = 'min') {
  const onCommit = vi.fn()
  render(<RangeNumberInput label="Rating" side={side} value={value} bound={bound} otherValue={otherValue} inputMode="decimal" onCommit={onCommit} />)
  return { input: screen.getByRole('textbox', { name: `Rating ${side === 'min' ? 'minimum' : 'maximum'}` }), onCommit }
}

describe('RangeNumberInput', () => {
  it('commits only the new value after clearing and typing a replacement', () => {
    const { input, onCommit } = renderInput(1, 1, 100)
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '' } })
    fireEvent.change(input, { target: { value: '60' } })
    expect(onCommit).not.toHaveBeenCalled()
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCommit).toHaveBeenCalledWith(60)
  })

  it('does not turn a newly typed 60 into 601 after deleting the old value', () => {
    const { input, onCommit } = renderInput(1, 1, 100)
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '' } })
    fireEvent.change(input, { target: { value: '60' } })
    fireEvent.blur(input)
    expect(onCommit).toHaveBeenCalledWith(60)
  })

  it.each(['6,5', '6.5'])('parses decimal draft %s and displays a dot', (draft) => {
    const { input, onCommit } = renderInput(1, 1, 10)
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: draft } })
    expect(input).toHaveValue(draft)
    expect(parseRangeDraft(draft)).toBe(6.5)
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCommit).toHaveBeenCalledWith(6.5)
  })

  it('displays a committed comma decimal with a dot after blur', () => {
    function StatefulRangeInput() {
      const [value, setValue] = useState(1)
      return <RangeNumberInput label="Rating" side="min" value={value} bound={1} otherValue={10} inputMode="decimal" onCommit={setValue} />
    }
    render(<StatefulRangeInput />)
    const input = screen.getByRole('textbox', { name: 'Rating minimum' })
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '6,5' } })
    expect(input).toHaveValue('6,5')
    fireEvent.blur(input)
    expect(input).toHaveValue('6.5')
  })

  it('resets an empty draft to the bound on commit', () => {
    const { input, onCommit } = renderInput(4, 10, 1, 'max')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCommit).toHaveBeenCalledWith(10)
  })

  it('resets an invalid draft to its bound', () => {
    const { input, onCommit } = renderInput(4, 1, 10)
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'not a number' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCommit).toHaveBeenCalledWith(1)
  })

  it('shows an empty Any value when playtime maximum is at its upper bound', () => {
    render(<RangeNumberInput label="Playing time" side="max" value={400} bound={400} otherValue={60} inputMode="numeric" emptyAtBound placeholder="Any" onCommit={vi.fn()} />)
    expect(screen.getByRole('textbox', { name: 'Playing time maximum' })).toHaveValue('')
    expect(screen.getByPlaceholderText('Any')).toBeInTheDocument()
  })

  it('clamps a committed minimum to the maximum', () => {
    const { input, onCommit } = renderInput(4, 1, 8)
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '9' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCommit).toHaveBeenCalledWith(8)
  })
})

import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WakingState } from './WakingState'

describe('WakingState', () => {
  afterEach(() => vi.useRealTimers())

  it('appears only after a pending request lasts three seconds', () => {
    vi.useFakeTimers()
    const { rerender } = render(<WakingState isPending={false} />)
    act(() => vi.advanceTimersByTime(4000))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    rerender(<WakingState isPending />)
    act(() => vi.advanceTimersByTime(2999))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole('status', { name: 'Waking the library' })).toBeInTheDocument()
  })
})

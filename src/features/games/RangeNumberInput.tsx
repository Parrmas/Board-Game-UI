import { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from 'react'
import styles from './FilterRail.module.css'
import { parseRangeDraft } from './rangeDraft'

export type RangeNumberInputHandle = { commitDraft: () => number }

type Props = {
  label: string
  side: 'min' | 'max'
  value: number | undefined
  bound: number
  otherValue: number
  inputMode: 'decimal' | 'numeric'
  emptyAtBound?: boolean
  placeholder?: string
  onCommit: (value: number) => void
}

export const RangeNumberInput = forwardRef<RangeNumberInputHandle, Props>(function RangeNumberInput(
  { label, side, value, bound, otherValue, inputMode, emptyAtBound = false, placeholder, onCommit },
  ref,
) {
  const [draft, setDraft] = useState(() => getDisplayedValue(value, bound, emptyAtBound))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setDraft(getDisplayedValue(value, bound, emptyAtBound))
  }, [bound, emptyAtBound, focused, value])

  const commitDraft = useCallback(() => {
    const parsed = parseRangeDraft(draft)
    const low = side === 'min' ? bound : otherValue
    const high = side === 'max' ? bound : otherValue
    const next = parsed === undefined ? bound : Math.min(high, Math.max(low, parsed))
    onCommit(next)
    return next
  }, [bound, draft, onCommit, otherValue, side])

  useImperativeHandle(ref, () => ({ commitDraft }), [commitDraft])

  return (
    <label className={styles.rangeValueLabel}>
      <span>{side === 'min' ? 'Min' : 'Max'}</span>
      <input
        aria-label={`${label} ${side === 'min' ? 'minimum' : 'maximum'}`}
        type="text"
        inputMode={inputMode}
        value={draft}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => { commitDraft(); setFocused(false) }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') { event.preventDefault(); commitDraft() }
        }}
      />
    </label>
  )
})

function getDisplayedValue(value: number | undefined, bound: number, emptyAtBound: boolean): string {
  if (emptyAtBound && (value === undefined || value === bound)) return ''
  return String(value ?? bound)
}

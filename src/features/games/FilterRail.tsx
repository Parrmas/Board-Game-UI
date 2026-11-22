import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getFilterOptions, getGameCount, getReferences, searchReferences } from '../../api/games'
import { roundRangeBounds, type GameFilters } from '../../api/gameSearchParams'
import styles from './FilterRail.module.css'
import { RangeNumberInput, type RangeNumberInputHandle } from './RangeNumberInput'
import { getSliderKeyboardValue } from './sliderKeyboard'
import { referenceKinds } from './filterChips'

export type FilterRailHandle = { commitPendingDrafts: () => GameFilters }
type Props = { filters: GameFilters; name: string; onChange: (filters: GameFilters) => void; onApply?: () => void; onClose?: () => void; gamesCount: number; mobile: boolean }
type RangeInputKey = 'min_playtime' | 'max_playtime' | 'min_rating' | 'max_rating' | 'min_complexity' | 'max_complexity'
type RangeInputRegistry = Partial<Record<RangeInputKey, RangeNumberInputHandle>>

export const FilterRail = forwardRef<FilterRailHandle, Props>(function FilterRail({ filters, name, onChange, onApply, onClose, gamesCount, mobile }, forwardedRef) {
  const optionsQuery = useQuery({ queryKey: ['filterOptions'], queryFn: getFilterOptions, staleTime: 300_000 })
  const options = optionsQuery.data
  const draftCountQuery = useQuery({ queryKey: ['gameCount', name, filters], queryFn: () => getGameCount(name, filters), enabled: mobile })
  const ref = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const latestFiltersRef = useRef(filters)
  const rangeInputsRef = useRef<RangeInputRegistry>({})
  latestFiltersRef.current = filters

  useEffect(() => {
    if (mobile) titleRef.current?.focus()
  }, [mobile])

  useEffect(() => {
    if (!mobile) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const root = ref.current
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.()
      if (event.key !== 'Tab' || !root) return
      const focusable = [...root.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])')]
      if (!focusable.length) return
      if (event.shiftKey && (document.activeElement === focusable[0] || document.activeElement === titleRef.current)) { event.preventDefault(); focusable.at(-1)?.focus() }
      else if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0]?.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKeyDown) }
  }, [mobile, onClose])

  const update = (key: keyof GameFilters, value: number | number[] | undefined) => {
    const next = { ...latestFiltersRef.current }
    if (value === undefined || (Array.isArray(value) && !value.length)) delete next[key]
    else Object.assign(next, { [key]: value })
    latestFiltersRef.current = next
    onChange(next)
  }

  const getLatestFilters = () => latestFiltersRef.current
  const registerRangeInput = (key: RangeInputKey, input: RangeNumberInputHandle) => { rangeInputsRef.current[key] = input }
  const commitPendingDrafts = () => {
    const order: RangeInputKey[] = ['min_playtime', 'max_playtime', 'min_rating', 'max_rating', 'min_complexity', 'max_complexity']
    for (const key of order) rangeInputsRef.current[key]?.commitDraft()
    return latestFiltersRef.current
  }
  useImperativeHandle(forwardedRef, () => ({ commitPendingDrafts }), [])

  return (
    <aside ref={ref} className={`${styles.rail}${mobile ? ` ${styles.drawer}` : ''}`} aria-label="Game filters">
      <div className={styles.headingRow}>
        <h2 ref={titleRef} tabIndex={-1}>Filters</h2>
        {mobile && <button type="button" className={styles.close} aria-label="Close filters" onClick={onClose}>×</button>}
      </div>
      <div className={mobile ? styles.filterScroll : undefined}>
      {optionsQuery.isError && <p role="alert">Filter ranges could not load.</p>}
      {options && <>
        <fieldset className={styles.group}>
          <legend>Players</legend>
          <label htmlFor={`players-count${mobile ? '-drawer' : ''}`}>Number of players</label>
          <input id={`players-count${mobile ? '-drawer' : ''}`} type="number" min={options.players.min} max={options.players.max} value={filters.min_players ?? ''} placeholder="Any" onChange={(event) => {
            const value = event.target.value ? Number(event.target.value) : undefined
            const next = { ...latestFiltersRef.current }
            if (value === undefined) { delete next.min_players; delete next.max_players }
            else { next.min_players = value; next.max_players = value }
            latestFiltersRef.current = next
            onChange(next)
          }} />
        </fieldset>
        <RangeFilter kind="playtime" label="Playing time (minutes)" minKey="min_playtime" maxKey="max_playtime" valueMin={filters.min_playtime} valueMax={filters.max_playtime} bounds={options.playtime} onChange={update} step={5} getLatestFilters={getLatestFilters} registerInput={registerRangeInput} />
        <RangeFilter kind="rating" label="Rating" minKey="min_rating" maxKey="max_rating" valueMin={filters.min_rating} valueMax={filters.max_rating} bounds={roundRangeBounds(options.rating)} onChange={update} step={0.1} getLatestFilters={getLatestFilters} registerInput={registerRangeInput} />
        <RangeFilter kind="complexity" label="Complexity" minKey="min_complexity" maxKey="max_complexity" valueMin={filters.min_complexity} valueMax={filters.max_complexity} bounds={roundRangeBounds(options.complexity)} onChange={update} step={0.1} getLatestFilters={getLatestFilters} registerInput={registerRangeInput} />
      </>}
      {referenceKinds.map(({ key, label }) => <ReferencePicker key={key} kind={key} label={label} idPrefix={mobile ? 'drawer-' : ''} selectedIds={filters[key] ?? []} onChange={(ids) => update(key, ids)} />)}
      </div>
      {mobile && <div className={styles.applyWrap}><button type="button" className={styles.apply} onClick={onApply}>Show {(draftCountQuery.data?.total ?? gamesCount).toLocaleString()} games</button></div>}
    </aside>
  )
})

function RangeFilter({ kind, label, minKey, maxKey, valueMin, valueMax, bounds, onChange, step, getLatestFilters, registerInput }: {
  kind: 'playtime' | 'rating' | 'complexity'; label: string; minKey: 'min_playtime' | 'min_rating' | 'min_complexity'; maxKey: 'max_playtime' | 'max_rating' | 'max_complexity'; valueMin?: number; valueMax?: number; bounds: { min: number; max: number }; onChange: (key: keyof GameFilters, value: number | undefined) => void; step: number; getLatestFilters: () => GameFilters; registerInput: (key: RangeInputKey, input: RangeNumberInputHandle) => void
}) {
  const min = valueMin ?? bounds.min
  const max = valueMax ?? bounds.max
  const sliderMax = kind === 'playtime' ? Math.min(bounds.max, 300) : bounds.max
  const sliderMinValue = Math.max(bounds.min, Math.min(min, sliderMax))
  const sliderMaxValue = Math.max(bounds.min, Math.min(max, sliderMax))
  const setMin = (value: number) => {
    const currentMax = getLatestFilters()[maxKey] ?? bounds.max
    const clamped = Math.max(bounds.min, Math.min(value, currentMax))
    onChange(minKey, clamped <= bounds.min ? undefined : clamped)
  }
  const setMax = (value: number, fromSlider = false) => {
    if (fromSlider && value >= sliderMax) { onChange(maxKey, undefined); return }
    const currentMin = getLatestFilters()[minKey] ?? bounds.min
    const clamped = Math.min(bounds.max, Math.max(value, currentMin))
    onChange(maxKey, clamped >= bounds.max ? undefined : clamped)
  }
  const getThumbValue = (isMinimum: boolean) => isMinimum ? sliderMinValue : sliderMaxValue
  const onSliderKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>, isMinimum: boolean) => {
    const lower = isMinimum ? bounds.min : min
    const upper = isMinimum ? Math.min(max, sliderMax) : sliderMax
    const value = getSliderKeyboardValue(event.key, getThumbValue(isMinimum), step, lower, upper)
    if (value === undefined) return
    event.preventDefault()
    if (isMinimum) setMin(value)
    else setMax(value, true)
  }
  const formatValue = (value: number) => step < 1 ? value.toFixed(1) : String(value)
  const inputMode = kind === 'playtime' ? 'numeric' : 'decimal'
  return <fieldset className={styles.group}>
    <legend>{label}</legend>
    <div className={styles.rangeValues}>
      <RangeNumberInput ref={(input) => { if (input) registerInput(minKey, input) }} label={label} side="min" value={valueMin} bound={bounds.min} otherValue={max} inputMode={inputMode} onCommit={setMin} />
      <RangeNumberInput ref={(input) => { if (input) registerInput(maxKey, input) }} label={label} side="max" value={valueMax} bound={bounds.max} otherValue={min} inputMode={inputMode} emptyAtBound={kind === 'playtime'} placeholder={kind === 'playtime' ? 'Any' : undefined} onCommit={(value) => setMax(value)} />
    </div>
    <div className={styles.dualRange}>
      <input role="slider" tabIndex={0} aria-label={`Minimum ${label.toLowerCase()}`} aria-valuemin={bounds.min} aria-valuemax={Math.min(max, sliderMax)} aria-valuenow={sliderMinValue} aria-valuetext={`${formatValue(sliderMinValue)}${kind === 'playtime' ? ' minutes' : ''}`} type="range" min={bounds.min} max={sliderMax} step={step} value={sliderMinValue} onChange={(event) => setMin(Number(event.target.value))} onKeyDown={(event) => onSliderKeyDown(event, true)} />
      <input role="slider" tabIndex={0} aria-label={`Maximum ${label.toLowerCase()}`} aria-valuemin={min} aria-valuemax={sliderMax} aria-valuenow={sliderMaxValue} aria-valuetext={kind === 'playtime' && sliderMax >= 300 && sliderMaxValue >= 300 ? '300+ minutes' : `${formatValue(sliderMaxValue)}${kind === 'playtime' ? ' minutes' : ''}`} type="range" min={Math.min(min, sliderMax)} max={sliderMax} step={step} value={sliderMaxValue} onChange={(event) => setMax(Number(event.target.value), true)} onKeyDown={(event) => onSliderKeyDown(event, false)} />
    </div>
    {kind === 'playtime' && <p className={styles.rangeHint}>300+ minutes</p>}
  </fieldset>
}

function ReferencePicker({ kind, label, idPrefix, selectedIds, onChange }: { kind: (typeof referenceKinds)[number]['key']; label: string; idPrefix: string; selectedIds: number[]; onChange: (ids: number[]) => void }) {
  const [term, setTerm] = useState('')
  const [debounced, setDebounced] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = `${idPrefix}filter-${kind}`
  const listId = `${inputId}-listbox`
  useEffect(() => { const timer = window.setTimeout(() => setDebounced(term.trim().slice(0, 100)), 300); return () => window.clearTimeout(timer) }, [term])
  useEffect(() => { setActiveIndex(-1) }, [debounced])
  const selectedQuery = useQuery({ queryKey: ['references', kind, selectedIds], queryFn: () => getReferences(kind, selectedIds), enabled: selectedIds.length > 0, staleTime: 300_000 })
  const resultsQuery = useQuery({ queryKey: ['referenceSearch', kind, debounced], queryFn: () => searchReferences(kind, debounced), enabled: open && debounced.length > 0 })
  const selected = selectedQuery.data?.data ?? []
  const results = resultsQuery.data?.data.filter((item) => !selectedIds.includes(item.bgg_id)) ?? []
  const expanded = open && debounced.length > 0

  function select(item: { bgg_id: number; name: string }) {
    onChange([...selectedIds, item.bgg_id])
    setTerm('')
    setDebounced('')
    setActiveIndex(-1)
    setOpen(false)
    inputRef.current?.focus()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      setActiveIndex(-1)
    } else if (event.key === 'Tab') {
      setOpen(false)
      setActiveIndex(-1)
    } else if (event.key === 'Backspace' && !term && selectedIds.length) {
      onChange(selectedIds.slice(0, -1))
    } else if (event.key === 'ArrowDown' && results.length) {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((current) => (current + 1) % results.length)
    } else if (event.key === 'ArrowUp' && results.length) {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((current) => (current <= 0 ? results.length - 1 : current - 1))
    } else if (event.key === 'Enter' && expanded && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault()
      select(results[activeIndex]!)
    }
  }

  const searchLabel = `Search ${kind}`
  return <fieldset className={styles.group}>
    <legend>{label}</legend>
    {selected.map((item) => <button className={styles.selected} key={item.bgg_id} type="button" onClick={() => onChange(selectedIds.filter((id) => id !== item.bgg_id))}>{item.name} <span aria-hidden="true">×</span></button>)}
    <label className={styles.srOnly} htmlFor={inputId}>{searchLabel}</label>
    <div className={styles.pickerSearch}>
      <input
        ref={inputRef}
        id={inputId}
        role="combobox"
        aria-label={searchLabel}
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded && activeIndex >= 0 ? `${listId}-option-${results[activeIndex]?.bgg_id}` : undefined}
        type="search"
        value={term}
        maxLength={100}
        placeholder={`Find ${label.toLowerCase()}`}
        onFocus={() => setOpen(true)}
        onChange={(event) => { setTerm(event.target.value); setOpen(true); setActiveIndex(-1) }}
        onKeyDown={handleKeyDown}
        onBlur={() => { setOpen(false); setActiveIndex(-1) }}
      />
      {term && <button type="button" className={styles.pickerClear} aria-label={`Clear ${label.toLowerCase()} search`} onClick={() => { setTerm(''); setDebounced(''); setOpen(false); inputRef.current?.focus() }}>×</button>}
    </div>
    <span className={styles.srOnly} aria-live="polite" aria-atomic="true">{expanded && !resultsQuery.isPending ? `${results.length} results` : ''}</span>
    {expanded && <ul id={listId} className={styles.suggestions} role="listbox" aria-label={`${label} matches`}>
      {resultsQuery.isPending ? <li role="presentation">Searching…</li> : results.map((item, index) => <li id={`${listId}-option-${item.bgg_id}`} role="option" aria-selected={activeIndex === index} key={item.bgg_id} onMouseEnter={() => setActiveIndex(index)} onMouseDown={(event) => event.preventDefault()} onClick={() => select(item)}>{item.name}</li>)}
      {!resultsQuery.isPending && !results.length && <li role="presentation">No matches</li>}
    </ul>}
  </fieldset>
}

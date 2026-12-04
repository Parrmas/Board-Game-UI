import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { getFilterOptions, getGameCount, getGames, getReferences } from '../../api/games'
import { roundRangeBounds, type GameFilters } from '../../api/gameSearchParams'
import { parseGameSearchParams, serializeGameSearchParams } from '../../api/gameSearchParams'
import { FilterRail, type FilterRailHandle } from './FilterRail'
import { filterChips, referenceKinds, type ReferenceChipNames } from './filterChips'
import { formatGameCount } from './gameCountLabel'
import { GameCard } from '../../components/GameCard'
import { QueryError } from '../../components/QueryError'
import { WakingState } from '../../components/WakingState'
import styles from './GamesPage.module.css'

const PAGE_SIZE = 24

export function GamesPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { page, name, filters } = useMemo(() => parseGameSearchParams(location.search), [location.search])
  const [search, setSearch] = useState(name)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [draftFilters, setDraftFilters] = useState<GameFilters>(filters)
  const draftFiltersRef = useRef(draftFilters)
  const [desktopDraftFilters, setDesktopDraftFilters] = useState<GameFilters>(filters)
  const drawerRef = useRef<FilterRailHandle>(null)
  const searchRef = useRef(search)
  const resultsRef = useRef<HTMLDivElement>(null)
  const filterButtonRef = useRef<HTMLButtonElement>(null)
  const drawerWasOpen = useRef(false)
  const previousPage = useRef(page)
  searchRef.current = search

  useEffect(() => { if (name !== searchRef.current.trim()) setSearch(name) }, [name])
  useEffect(() => {
    const trimmed = search.trim()
    if (trimmed === name) return
    const timer = window.setTimeout(() => {
      const query = serializeGameSearchParams({ page: 1, name: trimmed, filters })
      navigate({ pathname: location.pathname, search: query ? `?${query}` : '' }, { replace: true })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [filters, location.pathname, name, navigate, search])

  const gamesQuery = useQuery({
    queryKey: ['games', page, name, filters],
    queryFn: () => getGames({ page, name, limit: PAGE_SIZE, filters }),
    placeholderData: (previousData) => previousData,
  })
  const countQuery = useQuery({
    queryKey: ['gameCount', name, filters],
    queryFn: () => getGameCount(name, filters),
    placeholderData: (previousData) => previousData,
  })
  const optionsQuery = useQuery({ queryKey: ['filterOptions'], queryFn: getFilterOptions, staleTime: 300_000 })
  const referenceQueries = useQueries({ queries: referenceKinds.map(({ key }) => {
    const ids = filters[key] ?? []
    return { queryKey: ['references', key, ids], queryFn: () => getReferences(key, ids), enabled: ids.length > 0, staleTime: 300_000 }
  }) })
  const games = gamesQuery.data?.data
  const total = countQuery.data?.total ?? 0
  const pageCount = Math.ceil(total / PAGE_SIZE)
  const isInitialLoading = gamesQuery.isPending && !games
  const hasInitialError = (gamesQuery.isError && !games) || (countQuery.isError && !countQuery.data) || (retrying && !games)
  const retry = async () => {
    setRetrying(true)
    try {
      await Promise.all([gamesQuery.refetch(), countQuery.refetch()])
    } finally {
      setRetrying(false)
    }
  }

  const writeUrl = useCallback((nextPage: number, nextName: string, nextFilters: GameFilters, replace = false) => {
    const query = serializeGameSearchParams({ page: nextPage, name: nextName, filters: nextFilters }, optionsQuery.data && {
      playtime: optionsQuery.data.playtime, rating: roundRangeBounds(optionsQuery.data.rating), complexity: roundRangeBounds(optionsQuery.data.complexity),
    })
    navigate({ pathname: location.pathname, search: query ? `?${query}` : '' }, { replace })
  }, [location.pathname, navigate, optionsQuery.data])
  useEffect(() => { setDesktopDraftFilters(filters) }, [filters])
  useEffect(() => {
    if (JSON.stringify(desktopDraftFilters) === JSON.stringify(filters)) return
    const timer = window.setTimeout(() => writeUrl(1, name, desktopDraftFilters), 300)
    return () => window.clearTimeout(timer)
  }, [desktopDraftFilters, filters, name, writeUrl])

  const changePage = useCallback((nextPage: number, replace = false) => writeUrl(nextPage, name, filters, replace), [filters, name, writeUrl])
  const applyFilters = useCallback((next: GameFilters) => { setDesktopDraftFilters(next); writeUrl(1, name, next) }, [name, writeUrl])
  const updateDrawerDraft = useCallback((next: GameFilters) => { draftFiltersRef.current = next; setDraftFilters(next) }, [])
  const openDrawer = () => { draftFiltersRef.current = filters; setDraftFilters(filters); setMobileOpen(true) }
  const closeDrawer = () => { draftFiltersRef.current = filters; setDraftFilters(filters); setMobileOpen(false) }
  const applyDrawerDraft = () => {
    const next = drawerRef.current?.commitPendingDrafts() ?? draftFiltersRef.current
    draftFiltersRef.current = next
    setDraftFilters(next)
    writeUrl(1, name, next)
    setMobileOpen(false)
  }

  useEffect(() => {
    if (!countQuery.isSuccess || countQuery.isPlaceholderData) return
    const lastPage = Math.max(pageCount, 1)
    if (page > lastPage) changePage(lastPage, true)
  }, [changePage, countQuery.isPlaceholderData, countQuery.isSuccess, page, pageCount])
  useEffect(() => {
    if (previousPage.current !== page) { resultsRef.current?.scrollIntoView?.({ block: 'start' }); previousPage.current = page }
  }, [page])
  useEffect(() => {
    if (!mobileOpen) { draftFiltersRef.current = filters; setDraftFilters(filters) }
    if (mobileOpen) drawerWasOpen.current = true
    else if (drawerWasOpen.current) { filterButtonRef.current?.focus(); drawerWasOpen.current = false }
  }, [filters, mobileOpen])

  function updateSearch(value: string) { setSearch(value.slice(0, 100)) }
  const hasActiveFilters = Boolean(name) || Object.keys(filters).length > 0
  const referenceNames: ReferenceChipNames = Object.fromEntries(referenceKinds.map(({ key }, index) => {
    const query = referenceQueries[index]
    const names = Object.fromEntries((query?.data?.data ?? []).map((item) => [item.bgg_id, item.name]))
    return [key, { status: query?.status ?? 'pending', names }]
  }))
  const chips = filterChips(filters, optionsQuery.data, referenceNames)
  const removeChip = (key: keyof GameFilters) => {
    const next = { ...filters }
    if (key === 'min_players') { delete next.min_players; delete next.max_players }
    else if (key === 'min_playtime') delete next.min_playtime
    else if (key === 'max_playtime') delete next.max_playtime
    else if (key === 'min_rating') delete next.min_rating
    else if (key === 'max_rating') delete next.max_rating
    else if (key === 'min_complexity') delete next.min_complexity
    else if (key === 'max_complexity') delete next.max_complexity
    else delete next[key]
    applyFilters(next)
  }
  const clearAll = () => { draftFiltersRef.current = {}; setDraftFilters({}); setSearch(''); applyFilters({}) }

  return (
    <section className={styles.page} aria-labelledby="games-title">
      <header className={styles.header}>
        <p className={styles.kicker}>The Border / Catalogue</p>
        <h1 id="games-title">Find a game.</h1>
        <div className={styles.searchRow}>
          <label htmlFor="game-search">Search by name</label>
          <div className={styles.searchControl}>
            <input id="game-search" type="search" value={search} maxLength={100} placeholder="Try a title or part of one" onChange={(event) => updateSearch(event.target.value)} />
            {search && <button type="button" aria-label="Clear search" onClick={() => updateSearch('')}>×</button>}
          </div>
        </div>
      </header>
      <div className={styles.catalogueLayout}>
        <div className={styles.desktopFilters}><FilterRail filters={desktopDraftFilters} name={name} onChange={setDesktopDraftFilters} gamesCount={total} mobile={false} /></div>
        <div className={styles.resultsColumn}>
          <div className={styles.filterBar}>
            <button ref={filterButtonRef} type="button" onClick={openDrawer}>Filters <span>{chips.length + (name ? 1 : 0)}</span></button>
          </div>
          {hasActiveFilters && <div className={styles.chips} aria-label="Active filters">
            {name && <button type="button" className={styles.chip} onClick={() => updateSearch('')}>Name: {name} <span aria-hidden="true">×</span></button>}
            {chips.map((chip) => <button type="button" className={styles.chip} key={chip.key} onClick={() => removeChip(chip.key)}>{chip.label} <span aria-hidden="true">×</span></button>)}
            <button type="button" className={styles.clearButton} onClick={clearAll}>Clear all</button>
          </div>}
          {mobileOpen && <><button type="button" className={styles.scrim} aria-label="Close filters" onClick={closeDrawer} /><FilterRail ref={drawerRef} filters={draftFilters} name={name} onChange={updateDrawerDraft} gamesCount={total} mobile onApply={applyDrawerDraft} onClose={closeDrawer} /></>}
          <WakingState isPending={isInitialLoading} />
          {hasInitialError ? <QueryError message="The library could not load." onRetry={retry} isRetrying={retrying || gamesQuery.isFetching || countQuery.isFetching} /> : <>
            {(gamesQuery.isError || countQuery.isError || retrying) && <QueryError message="The library could not refresh." onRetry={retry} isRetrying={retrying || gamesQuery.isFetching || countQuery.isFetching} />}
            {!isInitialLoading && countQuery.data && <p className={styles.resultCount} aria-live="polite" aria-atomic="true">{formatGameCount(total, hasActiveFilters)}</p>}
            {isInitialLoading ? <SkeletonGrid /> : games?.length ? <div ref={resultsRef}>
              <div className={styles.grid} aria-busy={gamesQuery.isFetching}>{games.map((game) => <GameCard key={game.bgg_id} game={game} />)}</div>
              {pageCount > 1 && <Pagination page={page} pageCount={pageCount} onPageChange={changePage} />}
            </div> : !gamesQuery.isPending && !gamesQuery.isError ? <div className={styles.empty}>
              <div className={styles.checker} aria-hidden="true" /><h2>{hasActiveFilters ? 'No games match these filters' : 'No games found'}</h2>
              <p>Try changing your filters, or clear all to browse the library.</p>
              {hasActiveFilters && <button type="button" className={styles.emptyClear} onClick={clearAll}>Clear all filters</button>}
            </div> : null}
          </>}
        </div>
      </div>
    </section>
  )
}

function SkeletonGrid() {
  return (
    <div className={styles.grid} role="status" aria-label="Loading games">
      {Array.from({ length: 12 }, (_, index) => (
        <div className={styles.skeleton} key={index} aria-hidden="true">
          <span className={styles.skeletonArt} />
          <div className={styles.skeletonDetails}>
            <div className={styles.skeletonTitle}><i /><i /></div>
            <div className={styles.skeletonMetadata}><span><i /><i /></span><span><i /><i /></span><span><i /><i /></span></div>
            <span className={styles.skeletonMobileStats} />
          </div>
        </div>
      ))}
    </div>
  )
}

type PaginationProps = { page: number; pageCount: number; onPageChange: (page: number) => void }

function Pagination({ page, pageCount, onPageChange }: PaginationProps) {
  const pageItems = getPageItems(page, pageCount)
  return (
    <nav className={styles.pagination} aria-label="Game pages">
      <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
      <div className={styles.pageNumbers}>
        {pageItems.map((item, index) => typeof item === 'number' ? (
          <button type="button" key={item} aria-label={`Page ${item}`} aria-current={page === item ? 'page' : undefined} onClick={() => onPageChange(item)}>{item}</button>
        ) : <span key={`ellipsis-${index}`} aria-hidden="true">…</span>)}
      </div>
      <button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>Next</button>
    </nav>
  )
}

function getPageItems(page: number, pageCount: number): Array<number | '…'> {
  const visiblePages = [...new Set([1, pageCount, page - 1, page, page + 1]
    .filter((number) => number >= 1 && number <= pageCount))].sort((left, right) => left - right)
  const items: Array<number | '…'> = []
  let previous = 0
  for (const number of visiblePages) {
    if (number - previous > 2) items.push('…')
    items.push(number)
    previous = number
  }
  return items
}

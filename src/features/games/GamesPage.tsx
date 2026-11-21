import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { getGameCount, getGames } from '../../api/games'
import { parseGameSearchParams } from '../../api/gameSearchParams'
import { GameCard } from '../../components/GameCard'
import { WakingState } from '../../components/WakingState'
import styles from './GamesPage.module.css'

const PAGE_SIZE = 24

export function GamesPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { page, name } = parseGameSearchParams(location.search)
  const [search, setSearch] = useState(name)
  const searchRef = useRef(search)
  const resultsRef = useRef<HTMLDivElement>(null)
  const previousPage = useRef(page)
  searchRef.current = search

  useEffect(() => {
    if (name !== searchRef.current.trim()) setSearch(name)
  }, [name])

  useEffect(() => {
    const trimmed = search.trim()
    if (trimmed === name) return
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams()
      if (trimmed) params.set('name', trimmed)
      navigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : '' }, { replace: true })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [location.pathname, name, navigate, search])

  const gamesQuery = useQuery({
    queryKey: ['games', page, name],
    queryFn: () => getGames({ page, name, limit: PAGE_SIZE }),
    placeholderData: (previousData) => previousData,
  })
  const countQuery = useQuery({
    queryKey: ['gameCount', name],
    queryFn: () => getGameCount(name),
    placeholderData: (previousData) => previousData,
  })

  const games = gamesQuery.data?.data
  const total = countQuery.data?.total ?? 0
  const pageCount = Math.ceil(total / PAGE_SIZE)
  const isInitialLoading = gamesQuery.isPending && !games
  const hasInitialError = (gamesQuery.isError && !games) || (countQuery.isError && !countQuery.data)
  const retry = () => {
    void gamesQuery.refetch()
    void countQuery.refetch()
  }

  const changePage = useCallback((nextPage: number, replace = false) => {
    const params = new URLSearchParams()
    if (nextPage > 1) params.set('page', String(nextPage))
    if (name) params.set('name', name)
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : '' }, { replace })
  }, [location.pathname, name, navigate])

  useEffect(() => {
    if (!countQuery.isSuccess || countQuery.isPlaceholderData) return
    const lastPage = Math.max(pageCount, 1)
    if (page > lastPage) changePage(lastPage, true)
  }, [changePage, countQuery.isPlaceholderData, countQuery.isSuccess, page, pageCount])

  useEffect(() => {
    if (previousPage.current !== page) {
      resultsRef.current?.scrollIntoView?.({ block: 'start' })
      previousPage.current = page
    }
  }, [page])

  function updateSearch(value: string) {
    setSearch(value.slice(0, 100))
  }

  return (
    <section className={styles.page} aria-labelledby="games-title">
      <header className={styles.header}>
        <p className={styles.kicker}>The Border / Catalogue</p>
        <h1 id="games-title">Find a game.</h1>
        <div className={styles.searchRow}>
          <label htmlFor="game-search">Search by name</label>
          <div className={styles.searchControl}>
            <input
              id="game-search"
              type="search"
              value={search}
              maxLength={100}
              placeholder="Try a title or part of one"
              onChange={(event) => updateSearch(event.target.value)}
            />
            {search && <button type="button" aria-label="Clear search" onClick={() => updateSearch('')}>Clear</button>}
          </div>
        </div>
      </header>

      <WakingState isPending={isInitialLoading} />

      {hasInitialError ? (
        <div className={styles.error} role="alert">
          <p>The library could not load.</p>
          <button type="button" onClick={retry}>Try again</button>
        </div>
      ) : (
        <>
          {(gamesQuery.isError || countQuery.isError) && (
            <div className={styles.inlineError} role="alert">
              <span>The library could not refresh.</span>
              <button type="button" onClick={retry}>Try again</button>
            </div>
          )}
          {isInitialLoading ? <SkeletonGrid /> : games?.length ? (
            <div ref={resultsRef}>
              <p className={styles.resultCount} aria-live="polite" aria-atomic="true">{total.toLocaleString()} games in the library</p>
              <div className={styles.grid} aria-busy={gamesQuery.isFetching}>
                {games.map((game) => <GameCard key={game.bgg_id} game={game} />)}
              </div>
              {pageCount > 1 && <Pagination page={page} pageCount={pageCount} onPageChange={changePage} />}
            </div>
          ) : !gamesQuery.isPending && !gamesQuery.isError ? (
            <div className={styles.empty}>
              <div className={styles.checker} aria-hidden="true" />
              <h2>No games found</h2>
              <p>Try another name, or clear your search to browse the library.</p>
            </div>
          ) : null}
        </>
      )}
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

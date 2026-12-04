import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Navigate, useLocation } from 'react-router-dom'
import { getProfileGames } from '../../api/auth'
import { GameCard } from '../../components/GameCard'
import { WakingState } from '../../components/WakingState'
import { QueryError } from '../../components/QueryError'
import { useAuth } from './authContext'
import styles from './AuthPages.module.css'

export function ShelfPage() {
  const [retrying, setRetrying] = useState(false)
  const { user, ready } = useAuth()
  const location = useLocation()
  const query = useQuery({ queryKey: ['profileGames'], queryFn: getProfileGames, enabled: Boolean(user) })
  if (ready && !user) return <Navigate to="/sign-in" replace state={{ returnTo: `${location.pathname}${location.search}` }} />
  if (!ready || (query.isPending && !retrying)) return <section className={styles.page}><h1>My shelf</h1><WakingState isPending /></section>
  if (query.isError || retrying) return <section className={styles.page}><h1>My shelf</h1><QueryError message="Your shelf could not load." onRetry={async () => { setRetrying(true); try { await query.refetch() } finally { setRetrying(false) } }} isRetrying={retrying || query.isFetching} /></section>
  return <section className={styles.page}><h1>My shelf</h1>{query.data?.length ? <div className={styles.grid}>{query.data.map((game) => <GameCard key={game.bgg_id} game={game} />)}</div> : <div className={styles.empty}><div className={styles.checker} aria-hidden="true"/><h2>Your shelf is empty</h2><p>Save a game from Browse to keep it here.</p></div>}</section>
}

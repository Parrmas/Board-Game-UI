import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getGame, type GameDetail, type ReferenceKind, type ReferenceItem } from '../../api/games'
import { ApiError } from '../../api/client'
import { serializeGameSearchParams } from '../../api/gameSearchParams'
import { WakingState } from '../../components/WakingState'
import { QueryError } from '../../components/QueryError'
import styles from './GameDetailPage.module.css'
import { useSavedGame } from '../auth/useSavedGame'

const referenceGroups: Array<{ key: ReferenceKind; label: string }> = [
  { key: 'categories', label: 'Categories' },
  { key: 'mechanics', label: 'Mechanics' },
  { key: 'designers', label: 'Designers' },
  { key: 'publishers', label: 'Publishers' },
]

export function GameDetailPage() {
  const [retrying, setRetrying] = useState(false)
  const { id: rawId } = useParams()
  const location = useLocation()
  const id = rawId && /^\d+$/.test(rawId) ? Number(rawId) : NaN
  const validId = Number.isSafeInteger(id) && id > 0
  const gameQuery = useQuery({ queryKey: ['game', id], queryFn: () => getGame(id), enabled: validId })
  const game = gameQuery.data?.data[0]
  const returnTo = (location.state as { returnTo?: unknown } | null)?.returnTo
  const browseHref = typeof returnTo === 'string' && returnTo.startsWith('/games') ? returnTo : '/games'

  if (!validId || (gameQuery.isSuccess && !game) || (gameQuery.error instanceof ApiError && gameQuery.error.status === 404)) {
    return <section className={styles.page}><Link className={styles.back} to={browseHref}>← Back to browse</Link><div className={styles.notFound}><div className={styles.checker} aria-hidden="true" /><h1>Game not found</h1><p>This game isn’t in the library.</p><Link className={styles.browseAll} to="/games">Browse all games</Link></div></section>
  }

  if (!game) return <section className={styles.page}><Link className={styles.back} to={browseHref}>← Back to browse</Link><WakingState isPending={gameQuery.isPending && !retrying} />{(gameQuery.isError || retrying) && <QueryError message="The game could not load." onRetry={async () => { setRetrying(true); try { await gameQuery.refetch() } finally { setRetrying(false) } }} isRetrying={retrying || gameQuery.isFetching} />}</section>

  return <Detail game={game} browseHref={browseHref} />
}

function Detail({ game, browseHref }: { game: GameDetail; browseHref: string }) {
  const [imageFailed, setImageFailed] = useState(false)
  const savedGame = useSavedGame(game.bgg_id)
  const players = game.min_players != null && game.max_players != null
    ? game.min_players === game.max_players ? String(game.min_players) : `${game.min_players}–${game.max_players}`
    : '—'
  const quickLook = [
    ['Players', players],
    ['Playing time', game.playing_time != null ? `${game.playing_time} min` : game.min_playtime != null && game.max_playtime != null ? `${game.min_playtime}–${game.max_playtime} min` : '—'],
    ['Minimum age', game.min_age != null ? `${game.min_age}+` : '—'],
    ['Year', game.year_published ?? '—'],
    ['Rating', game.average_rating != null ? game.average_rating.toFixed(1) : '—'],
    ['Complexity', game.complexity_weight != null ? game.complexity_weight.toFixed(2) : '—'],
  ] as const

  return <article className={styles.page}>
    <Link className={styles.back} to={browseHref}>← Back to browse</Link>
    <header className={styles.heading}><p className={styles.kicker}>The Border / Game file</p><h1>{game.name}</h1></header>
    <div className={styles.layout}>
      <div className={styles.art}>
        {game.image_url && !imageFailed ? <img src={game.image_url} alt={`${game.name} box art`} onError={() => setImageFailed(true)} /> : <span className={styles.fallback}>{game.name}</span>}
      </div>
      <section className={styles.quickLook} aria-labelledby="quick-look-title">
        <h2 id="quick-look-title">Quick look</h2>
        <dl>{quickLook.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <div className={styles.saveGroup}>
          <button type="button" className={`${styles.save}${savedGame.saved ? ` ${styles.saved}` : ''}`} aria-label="Save to shelf" aria-pressed={savedGame.saved} disabled={savedGame.pending} onClick={savedGame.toggle}>{savedGame.saved ? 'Saved to shelf' : 'Save to shelf'}</button>
          {savedGame.error && <p className={styles.saveMessage} role="status" aria-live="polite">{savedGame.error}</p>}
        </div>
      </section>
    </div>
    {game.description && <section className={styles.description}><h2>Description</h2><p>{game.description}</p></section>}
    <div className={styles.referenceGrid}>{referenceGroups.map(({ key, label }) => <ReferenceSection key={key} kind={key} label={label} items={game[key]} />)}</div>
  </article>
}

function ReferenceSection({ kind, label, items }: { kind: ReferenceKind; label: string; items: ReferenceItem[] }) {
  if (!items.length) return null
  return <section className={styles.references}><h2>{label}</h2><ul>{items.map((item) => {
    const search = serializeGameSearchParams({ page: 1, name: '', filters: { [kind]: [item.bgg_id] } })
    return <li key={item.bgg_id}><Link to={`/games?${search}`}>{item.name}</Link></li>
  })}</ul></section>
}

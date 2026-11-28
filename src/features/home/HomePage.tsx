import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  getBestForPlayers,
  getOverallStats,
  getPopularCategories,
  getTopRated,
} from "../../api/discovery";
import { serializeGameSearchParams } from "../../api/gameSearchParams";
import type { GameFilters } from "../../api/gameSearchParams";
import type { GameDetail } from "../../api/games";
import { GameCard } from "../../components/GameCard";
import { QueryError } from "../../components/QueryError";
import { WakingState } from "../../components/WakingState";
import styles from "./HomePage.module.css";

export function HomePage() {
  const [players, setPlayers] = useState(2);
  const [retrying, setRetrying] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();
  const categories = useQuery({
    queryKey: ["popularCategories"],
    queryFn: getPopularCategories,
    staleTime: 300_000,
  });
  const topRated = useQuery({
    queryKey: ["topRated"],
    queryFn: getTopRated,
    staleTime: 300_000,
  });
  const stats = useQuery({
    queryKey: ["overallStats"],
    queryFn: getOverallStats,
    staleTime: 300_000,
  });
  const best = useQuery({
    queryKey: ["bestForPlayers", players],
    queryFn: () => getBestForPlayers(players),
    staleTime: 300_000,
  });
  const retry = async (key: string, refetch: () => Promise<unknown>) => {
    setRetrying((current) => ({ ...current, [key]: true }));
    try {
      await refetch();
    } finally {
      setRetrying((current) => ({ ...current, [key]: false }));
    }
  };
  const pending = categories.isPending || topRated.isPending || stats.isPending;
  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="home-title">
        <p className={styles.kicker}>A place to find your next table</p>
        <h1 id="home-title">The Border is a board game library.</h1>
        <p className={styles.intro}>
          Search the collection, browse by category, and find a game for the
          people around your table.
        </p>
        <form
          className={styles.search}
          onSubmit={(event) => {
            event.preventDefault();
            const value =
              new FormData(event.currentTarget)
                .get("name")
                ?.toString()
                .trim() ?? "";
            const query = serializeGameSearchParams({
              page: 1,
              name: value,
              filters: {},
            });
            navigate(`/games${query ? `?${query}` : ""}`);
          }}
        >
          <label htmlFor="home-search">Search the library</label>
          <div>
            <input
              id="home-search"
              name="name"
              maxLength={100}
              placeholder="Search by game name"
            />
            <button type="submit">Search</button>
          </div>
        </form>
      </section>
      <WakingState isPending={pending} />
      <section className={styles.section} aria-labelledby="categories-title">
        <div className={styles.sectionHeading}>
          <p className={styles.kicker}>Browse the shelves</p>
          <h2 id="categories-title">By category</h2>
        </div>
        {categories.data?.data.length ? (
          <div className={styles.categoryGrid}>
            {categories.data.data.map((category) => (
              <Link
                className={styles.category}
                key={category.bgg_id}
                to={gamesPath({ categories: [category.bgg_id] })}
              >
                <span>{category.name}</span>
                <small>
                  {category.gameCount}{" "}
                  {category.gameCount === 1 ? "game" : "games"}
                </small>
              </Link>
            ))}
          </div>
        ) : categories.isError || retrying.categories ? (
          <QueryError
            message="Categories could not load."
            onRetry={() => retry("categories", categories.refetch)}
            isRetrying={retrying.categories || categories.isFetching}
          />
        ) : (
          <Message query={categories} label="Categories" />
        )}
      </section>
      <GameShelf
        title="Top rated"
        games={topRated.data?.data ?? []}
        loading={topRated.isPending}
        error={topRated.isError || retrying.topRated === true}
        onRetry={() => retry("topRated", topRated.refetch)}
        isRetrying={retrying.topRated === true || topRated.isFetching}
      />
      <section className={styles.section} aria-labelledby="players-title">
        <div className={styles.playerHeading}>
          <div>
            <p className={styles.kicker}>Find a table fit</p>
            <h2 id="players-title">Who’s playing?</h2>
          </div>
          <label className={styles.playerSelect}>
            Players
            <select
              aria-label="Number of players"
              value={players}
              onChange={(event) => setPlayers(Number(event.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div aria-live="polite">
          {best.data?.data.length ? (
            <div className={styles.playerResults}>
              {best.data.data.map((game) => (
                <Link
                  key={game.bgg_id}
                  to={`/games/${game.bgg_id}`}
                  className={styles.playerGame}
                >
                  <span>{game.name}</span>
                  <small>
                    {game.average_rating?.toFixed(1) ?? "—"} rating
                  </small>
                </Link>
              ))}
            </div>
          ) : best.isError || retrying.best ? (
            <QueryError
              message="Games for this table could not load."
              onRetry={() => retry("best", best.refetch)}
              isRetrying={retrying.best === true || best.isFetching}
            />
          ) : best.isPending ? (
            <p className={styles.muted}>Finding games for {players} players…</p>
          ) : (
            <p className={styles.muted}>No games for this table to show.</p>
          )}
        </div>
        <Link
          className={styles.more}
          to={gamesPath({ min_players: players, max_players: players })}
        >
          Browse all games for {players}
        </Link>
      </section>
      {stats.data && (
        <p className={styles.collection}>
          <span>{stats.data.summary.totalGames.toLocaleString()} games</span>
          <span>
            {stats.data.summary.totalCategories.toLocaleString()} categories
          </span>
          <span>
            {stats.data.summary.totalDesigners.toLocaleString()} designers
          </span>
          <span>
            {stats.data.summary.totalPublishers.toLocaleString()} publishers
          </span>
        </p>
      )}
      {!stats.data && (stats.isError || retrying.stats) && (
        <QueryError
          message="Collection totals could not load."
          onRetry={() => retry("stats", stats.refetch)}
          isRetrying={retrying.stats === true || stats.isFetching}
        />
      )}
    </div>
  );
}

function gamesPath(filters: GameFilters) {
  const query = serializeGameSearchParams({ page: 1, name: "", filters });
  return `/games${query ? `?${query}` : ""}`;
}

function GameShelf({
  title,
  games,
  loading,
  error,
  onRetry,
  isRetrying,
}: {
  title: string;
  games: GameDetail[];
  loading: boolean;
  error: boolean;
  onRetry: () => void | Promise<unknown>;
  isRetrying: boolean;
}) {
  return (
    <section className={styles.section} aria-labelledby="top-rated-title">
      <div className={styles.sectionHeading}>
        <p className={styles.kicker}>From the collection</p>
        <h2 id="top-rated-title">{title}</h2>
      </div>
      {games.length ? (
        <div className={styles.shelf}>
          {games.map((game) => (
            <GameCard key={game.bgg_id} game={game} />
          ))}
        </div>
      ) : (
        error ? (
          <QueryError
            message={`${title} could not load.`}
            onRetry={onRetry}
            isRetrying={isRetrying}
          />
        ) : (
          <p className={styles.muted}>
            {loading ? "Loading games…" : "No games to show yet."}
          </p>
        )
      )}
    </section>
  );
}
function Message({
  query,
  label,
}: {
  query: { isPending: boolean; isError: boolean };
  label: string;
}) {
  return (
    <p className={styles.muted}>
      {query.isPending
        ? `Loading ${label.toLowerCase()}…`
        : query.isError
          ? `${label} could not load.`
          : `No ${label.toLowerCase()} to show.`}
    </p>
  );
}

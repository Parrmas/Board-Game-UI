import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import styles from "./GameCard.module.css";
import { useSavedGame } from "../features/auth/useSavedGame";

export type GameCardGame = {
  bgg_id: number;
  name: string;
  image_url?: string | null;
  min_players?: number | null;
  max_players?: number | null;
  playing_time?: number | null;
  year_published?: number | null;
};
type GameCardProps = { game: GameCardGame };

export function GameCard({ game }: GameCardProps) {
  const location = useLocation();
  const [imageFailed, setImageFailed] = useState(false);
  const savedGame = useSavedGame(game.bgg_id);
  const playerRange =
    game.min_players != null && game.max_players != null
      ? game.min_players === game.max_players
        ? String(game.min_players)
        : `${game.min_players}–${game.max_players}`
      : null;
  const playerCountLabel = playerRange
    ? `${playerRange} ${playerRange === "1" ? "player" : "players"}`
    : null;
  const mobileStats = [
    playerCountLabel,
    game.playing_time != null ? `${game.playing_time} min` : null,
    game.year_published != null ? String(game.year_published) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const imageUrl = game.image_url && !imageFailed ? game.image_url : null;
  return (
    <article className={styles.card}>
      <button
        type="button"
        className={`${styles.save}${savedGame.saved ? ` ${styles.saved}` : ""}`}
        aria-label={`Save ${game.name} to shelf`}
        aria-pressed={savedGame.saved}
        disabled={savedGame.pending}
        onClick={savedGame.toggle}
      >
        {savedGame.saved ? "Saved" : "Save"}
      </button>
      <span className={styles.liveStatus} role="status" aria-live="polite">
        {savedGame.error}
      </span>
      <Link
        className={styles.link}
        to={`/games/${game.bgg_id}`}
        state={{ returnTo: `${location.pathname}${location.search}` }}
      >
        <div
          className={`${styles.art}${imageUrl ? "" : ` ${styles.fallbackArt}`}`}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={`${game.name} box art`}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <span className={styles.fallback}>{game.name}</span>
          )}
        </div>
        <div className={styles.details}>
          <h3 className={styles.title}>{game.name}</h3>
          <dl className={styles.metadata}>
            <div>
              <dt>Players</dt>
              <dd>{playerRange ?? "—"}</dd>
            </div>
            <div>
              <dt>Playing time</dt>
              <dd>
                {game.playing_time != null ? `${game.playing_time} min` : "—"}
              </dd>
            </div>
            <div>
              <dt>Year</dt>
              <dd>{game.year_published ?? "—"}</dd>
            </div>
          </dl>
          {mobileStats && <p className={styles.mobileStats}>{mobileStats}</p>}
        </div>
      </Link>
    </article>
  );
}

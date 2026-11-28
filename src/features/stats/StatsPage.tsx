import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  getMostComplex,
  getOverallStats,
  getTopRated,
} from "../../api/discovery";
import type { GameDetail } from "../../api/games";
import { QueryError } from "../../components/QueryError";
import { WakingState } from "../../components/WakingState";
import {
  getHighlightedChartRow,
  getPlayerChartRows,
  getYearChartRows,
} from "./chartData";
import styles from "./StatsPage.module.css";

export function StatsPage() {
  const [retrying, setRetrying] = useState<Record<string, boolean>>({});
  const stats = useQuery({
    queryKey: ["overallStats"],
    queryFn: getOverallStats,
    staleTime: 300_000,
  });
  const rated = useQuery({
    queryKey: ["topRated"],
    queryFn: getTopRated,
    staleTime: 300_000,
  });
  const complex = useQuery({
    queryKey: ["mostComplex"],
    queryFn: getMostComplex,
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
  const data = stats.data;
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>The Border / Collection</p>
        <h1>Library stats.</h1>
        <p>A look across the games in this collection.</p>
      </header>
      <WakingState
        isPending={stats.isPending || rated.isPending || complex.isPending}
      />
      {stats.isError || retrying.stats ? (
        <QueryError
          message="Collection statistics could not load."
          onRetry={() => retry("stats", stats.refetch)}
          isRetrying={retrying.stats === true || stats.isFetching}
        />
      ) : (
        data && (
          <>
            <section className={styles.summary} aria-label="Collection totals">
              <Stat label="Games" value={data.summary.totalGames} />
              <Stat label="Categories" value={data.summary.totalCategories} />
              <Stat label="Designers" value={data.summary.totalDesigners} />
              <Stat label="Publishers" value={data.summary.totalPublishers} />
              <Stat
                label="Average rating"
                value={data.summary.averageRating.toFixed(1)}
              />
            </section>
            <section
              className={styles.chartGrid}
              aria-label="Collection charts"
            >
              <BarChart
                title="Games by player count"
                rows={getPlayerChartRows(data.players)}
                footnote="A game counts once per size it supports."
              />
              <BarChart
                title="Games by playing time"
                rows={data.playtime.map((row) => ({
                  label: row.range,
                  value: row.gameCount,
                }))}
              />
              <BarChart
                title="Games by publication year"
                rows={data.byYear.map((row) => ({
                  label: String(row.year),
                  value: row.gameCount,
                }))}
                compact
              />
            </section>
          </>
        )
      )}
      <section className={styles.rankings}>
        <Ranking
          title="Top rated"
          items={rated.data?.data ?? []}
          loading={rated.isPending}
          error={rated.isError || retrying.rated === true}
          onRetry={() => retry("rated", rated.refetch)}
          isRetrying={retrying.rated === true || rated.isFetching}
          metric={(game) => `${game.average_rating?.toFixed(1) ?? "—"} rating`}
        />
        <Ranking
          title="Most complex"
          items={complex.data?.data ?? []}
          loading={complex.isPending}
          error={complex.isError || retrying.complex === true}
          onRetry={() => retry("complex", complex.refetch)}
          isRetrying={retrying.complex === true || complex.isFetching}
          metric={(game) =>
            `${game.complexity_weight?.toFixed(2) ?? "—"} complexity`
          }
        />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className={styles.stat}>
      <span>{label}</span>
      <strong>
        {typeof value === "number" ? value.toLocaleString() : value}
      </strong>
    </div>
  );
}
function BarChart({
  title,
  rows,
  compact = false,
  footnote,
}: {
  title: string;
  rows: { label: string; value: number }[];
  compact?: boolean;
  footnote?: string;
}) {
  const visibleRows = compact ? getYearChartRows(rows) : rows;
  const max = Math.max(...visibleRows.map((row) => row.value), 1);
  const width = 360;
  const labelWidth = 112;
  const valueWidth = 38;
  const barSpace = width - labelWidth - valueWidth;
  const rowHeight = compact ? 25 : 30;
  const winner = getHighlightedChartRow(visibleRows);
  const description = rows
    .map((row) => `${row.label}: ${row.value} games`)
    .join("; ");
  return (
    <figure className={styles.chart}>
      <figcaption>{title}</figcaption>
      <svg
        viewBox={`0 0 ${width} ${Math.max(36, visibleRows.length * rowHeight)}`}
        role="img"
        aria-label={title}
        aria-describedby={`${title.replaceAll(" ", "-")}-text`}
      >
        <title>{title}</title>
        <desc>{description || "No chart data available."}</desc>
        {visibleRows.map((row, index) => {
          const y = index * rowHeight + 3;
          const highlighted = row === winner;
          const barWidth = Math.max(1, (row.value / max) * barSpace);
          return (
            <g key={`${row.label}-${index}`}>
              <text x="0" y={y + 15} className={styles.axisLabel}>
                {row.label}
              </text>
              <rect
                x={labelWidth}
                y={y + 3}
                width={barSpace}
                height="13"
                fill="var(--paper)"
              />
              <rect
                x={labelWidth}
                y={y + 3}
                width={barWidth}
                height="13"
                fill={
                  compact && highlighted ? "var(--signal-red)" : "var(--ink)"
                }
              />
              <text
                x={width - valueWidth + 6}
                y={y + 18}
                className={styles.valueLabel}
              >
                {row.value}
              </text>
            </g>
          );
        })}
      </svg>
      {footnote && <p className={styles.chartNote}>{footnote}</p>}
      <p id={`${title.replaceAll(" ", "-")}-text`} className={styles.srOnly}>
        {compact && rows.length > visibleRows.length
          ? `Chart shows the latest ${visibleRows.length} years. `
          : ""}
        {description || "No chart data available."}
      </p>
    </figure>
  );
}
function Ranking({
  title,
  items,
  loading,
  error,
  onRetry,
  isRetrying,
  metric,
}: {
  title: string;
  items: GameDetail[];
  loading: boolean;
  error: boolean;
  onRetry: () => void | Promise<unknown>;
  isRetrying: boolean;
  metric: (game: GameDetail) => string;
}) {
  return (
    <section className={styles.ranking}>
      <h2>{title}</h2>
      {items.length ? (
        <ol>
          {items.map((game) => (
            <li key={game.bgg_id}>
              <Link to={`/games/${game.bgg_id}`}>{game.name}</Link>
              <span>{metric(game)}</span>
            </li>
          ))}
        </ol>
      ) : (
        error ? (
          <QueryError
            message="Could not load this list."
            onRetry={onRetry}
            isRetrying={isRetrying}
          />
        ) : (
          <p className={styles.message}>
            {loading ? "Loading…" : "No games to show."}
          </p>
        )
      )}
    </section>
  );
}

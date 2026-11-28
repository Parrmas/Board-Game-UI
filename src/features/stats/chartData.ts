export type ChartRow = { label: string; value: number };

export function getYearChartRows<T>(rows: T[]): T[] {
  return rows.slice(-14);
}

export function getHighlightedChartRow(rows: ChartRow[]): ChartRow | undefined {
  return rows.reduce<ChartRow | undefined>(
    (best, row) => (!best || row.value >= best.value ? row : best),
    undefined,
  );
}

export function getPlayerChartRows(
  rows: { playerCount: number; gameCount: number }[],
): ChartRow[] {
  const countBySize = new Map(
    rows.map((row) => [row.playerCount, row.gameCount]),
  );
  const playerRows = Array.from({ length: 10 }, (_, index) => {
    const playerCount = index + 1;
    return {
      label: playerCount === 1 ? "1 player" : `${playerCount} players`,
      value: countBySize.get(playerCount) ?? 0,
    };
  });
  const elevenPlayerCount = countBySize.get(11);
  if (elevenPlayerCount !== undefined) {
    playerRows.push({ label: "11+ players", value: elevenPlayerCount });
  }
  return playerRows;
}

export type ChartRow = { label: string; value: number };

export function getYearChartRows<T>(rows: T[]): T[] {
  return rows.slice(-14);
}

export function getHighlightedChartRow(rows: ChartRow[]): ChartRow | undefined {
  return rows.reduce<ChartRow | undefined>(
    (best, row) => (!best || row.value > best.value ? row : best),
    undefined,
  );
}

export function getPlayerChartRows(
  rows: { playerCount: number; gameCount: number }[],
): ChartRow[] {
  const regularRows = rows.filter((row) => row.playerCount <= 10).slice(0, 10);
  const groupedRows = rows.filter(
    (row) => row.playerCount > 10 && row.playerCount <= 12,
  );
  const overflowRows = rows.filter((row) => row.playerCount > 12);
  const result = regularRows.map((row) => ({
    label: `${row.playerCount} players`,
    value: row.gameCount,
  }));
  if (groupedRows.length) {
    result.push({
      label: "11–12 players",
      value: groupedRows.reduce((sum, row) => sum + row.gameCount, 0),
    });
  }
  if (overflowRows.length) {
    result.push({
      label: "13+ players",
      value: overflowRows.reduce((sum, row) => sum + row.gameCount, 0),
    });
  }
  return result.slice(0, 12);
}

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import {
  getHighlightedChartRow,
  getPlayerChartRows,
  getYearChartRows,
} from "./chartData";
import { StatsPage } from "./StatsPage";

vi.mock("../../api/discovery", () => ({
  getOverallStats: vi.fn().mockResolvedValue({
    summary: {
      totalGames: 5,
      totalCategories: 2,
      totalDesigners: 3,
      totalPublishers: 4,
      averageRating: 7.5,
    },
    players: [{ playerCount: 2, gameCount: 4 }],
    playtime: [{ range: "0-30 min", gameCount: 2 }],
    byYear: [{ year: 2020, gameCount: 3 }],
  }),
  getTopRated: vi.fn().mockResolvedValue({ data: [] }),
  getMostComplex: vi.fn().mockResolvedValue({ data: [] }),
}));

describe("StatsPage", () => {
  it("selects the highlight from visible rows only", () => {
    const rows = [
      { label: "old record", value: 100 },
      ...Array.from({ length: 14 }, (_, index) => ({
        label: String(2000 + index),
        value: index + 1,
      })),
    ];
    const visibleRows = getYearChartRows(rows);
    expect(getHighlightedChartRow(visibleRows)?.label).toBe("2013");
  });

  it("shows only the latest fourteen years in the chart", () => {
    const years = Array.from({ length: 20 }, (_, index) => ({
      label: String(2000 + index),
      value: index,
    }));
    expect(getYearChartRows(years)).toHaveLength(14);
    expect(getYearChartRows(years)[0]?.label).toBe("2006");
  });

  it("caps player rows and groups higher counts as 13+", () => {
    const players = Array.from({ length: 20 }, (_, index) => ({
      playerCount: index + 1,
      gameCount: 1,
    }));
    const chartRows = getPlayerChartRows(players);
    expect(chartRows).toHaveLength(12);
    expect(chartRows.at(-1)).toEqual({ label: "13+ players", value: 8 });
  });

  it("renders chart summaries as accessible text and displays the collection totals", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <StatsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(await screen.findByText("5")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Games by player count" }),
    ).toBeInTheDocument();
    expect(
      document.getElementById("Games-by-player-count-text"),
    ).toHaveTextContent("2 players: 4 games");
  });
});

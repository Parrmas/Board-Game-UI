import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HomePage } from "./HomePage";

vi.mock("../../api/discovery", () => ({
  getPopularCategories: vi.fn().mockResolvedValue({
    data: [{ bgg_id: 14, name: "Adventure", gameCount: 20 }],
  }),
  getTopRated: vi.fn().mockResolvedValue({ data: [] }),
  getOverallStats: vi.fn().mockResolvedValue({
    summary: {
      totalGames: 100,
      totalCategories: 12,
      totalDesigners: 40,
      totalPublishers: 35,
    },
  }),
  getBestForPlayers: vi.fn().mockResolvedValue({ data: [] }),
}));

function LocationText() {
  const location = useLocation();
  return (
    <output>
      {location.pathname}
      {location.search}
    </output>
  );
}

afterEach(() => vi.clearAllMocks());

describe("HomePage", () => {
  it("submits an empty search without adding a name parameter", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/games" element={<LocationText />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByText("/games")).toBeInTheDocument();
  });

  it("submits a title search and links category tiles to category filters", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/games" element={<LocationText />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(
      await screen.findByRole("link", { name: /Adventure/ }),
    ).toHaveAttribute("href", "/games?categories=14");
    expect(
      screen.getByRole("link", { name: "Browse all games for 2" }),
    ).toHaveAttribute("href", "/games?min_players=2&max_players=2");
    fireEvent.change(screen.getByLabelText("Search the library"), {
      target: { value: "Azul" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByText("/games?name=Azul")).toBeInTheDocument();
  });
});

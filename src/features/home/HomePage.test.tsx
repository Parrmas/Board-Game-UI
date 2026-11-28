import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getBestForPlayers } from "../../api/discovery";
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

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderHomePage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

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

  it("shows the table error and retry button outside the bordered results grid", async () => {
    vi.mocked(getBestForPlayers).mockRejectedValueOnce(new Error("offline"));
    renderHomePage();

    expect(
      await screen.findByText("Games for this table could not load."),
    ).toBeInTheDocument();
    const retryButton = screen.getByRole("button", { name: "Try again" });
    expect(retryButton.closest('[class*="playerResults"]')).toBeNull();
  });

  it("refetches the table query when retry is clicked", async () => {
    const fetchBest = vi.mocked(getBestForPlayers);
    fetchBest.mockRejectedValueOnce(new Error("offline"));
    renderHomePage();
    const retryButton = await screen.findByRole("button", { name: "Try again" });
    const callsBeforeRetry = fetchBest.mock.calls.length;

    fireEvent.click(retryButton);

    await waitFor(() =>
      expect(fetchBest).toHaveBeenCalledTimes(callsBeforeRetry + 1),
    );
  });

  it("disables retry and changes its label while the table query is refetching", async () => {
    const fetchBest = vi.mocked(getBestForPlayers);
    fetchBest.mockRejectedValueOnce(new Error("offline"));
    let finishRetry = () => {};
    fetchBest.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishRetry = () => resolve({ data: [] });
        }),
    );
    renderHomePage();
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

    const retryButton = await screen.findByRole("button", {
      name: "Trying again…",
    });
    expect(retryButton).toBeDisabled();
    finishRetry();
  });
});

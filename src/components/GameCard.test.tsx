import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { GameCard, type GameCardGame } from "./GameCard";
import styles from "./GameCard.module.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthContext } from "../features/auth/authContext";

function renderCard(gameProps: GameCardGame) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <GameCard game={gameProps} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const game = {
  bgg_id: 13,
  name: "Catan",
  min_players: 3,
  max_players: 4,
  playing_time: 90,
  year_published: 1995,
};

describe("GameCard", () => {
  afterEach(cleanup);

  it("links to the game and displays catalogue metadata", () => {
    renderCard(game);

    expect(
      screen.getByRole("button", { name: "Save Catan to shelf" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("link", { name: /Catan/ })).toHaveAttribute(
      "href",
      "/games/13",
    );
    expect(screen.getByText("3–4")).toBeInTheDocument();
    expect(screen.getByText("90 min")).toBeInTheDocument();
    expect(screen.getByText("1995")).toBeInTheDocument();
    expect(screen.getByText("3–4 players · 90 min · 1995")).toBeInTheDocument();
  });

  it("keeps its accessible name stable when the visible save label changes", () => {
    const user = {
      id: "u1",
      email: "user@example.test",
      username: "Reader",
      firstName: "Read",
      lastName: "Er",
      role: "user" as const,
      savedGameIds: [13],
    };
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider
          value={{
            user,
            ready: true,
            signIn: async () => {},
            signUp: async () => {},
            signOut: async () => {},
          }}
        >
          <MemoryRouter>
            <GameCard game={game} />
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole("button", { name: "Save Catan to shelf" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Save Catan to shelf" }),
    ).toHaveTextContent("Saved");
  });

  it("omits missing mobile stats and shows one player number when the range is equal", () => {
    renderCard({
      ...game,
      min_players: 2,
      max_players: 2,
      playing_time: null,
      year_published: null,
    });

    expect(screen.getByText("2 players")).toBeInTheDocument();
  });

  it("uses singular mobile metadata for exactly one player", () => {
    renderCard({ ...game, min_players: 1, max_players: 1 });

    expect(screen.getByText("1 player · 90 min · 1995")).toBeInTheDocument();
  });

  it("uses the game name when art is absent or fails to load", () => {
    const queryClient = new QueryClient();
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <GameCard game={game} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByRole("heading", { name: "Catan" })).toBeInTheDocument();

    rerender(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <GameCard game={{ ...game, image_url: "broken.png" }} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.error(screen.getByRole("img", { name: "Catan box art" }));
    expect(screen.getByRole("heading", { name: "Catan" })).toBeInTheDocument();
  });

  it("marks missing art for a wrapping tile when the mobile fallback name is long", () => {
    const longName =
      "An Extremely Long Board Game Name That Needs Several Lines";
    renderCard({ ...game, name: longName, image_url: null });

    const fallbackArt = document.querySelector(`.${styles.fallbackArt}`);
    expect(fallbackArt).toHaveTextContent(longName);
  });
});

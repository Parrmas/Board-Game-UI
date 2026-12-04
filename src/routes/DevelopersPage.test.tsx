import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DevelopersPage } from "./DevelopersPage";

describe("DevelopersPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the MCP setup, tool reference, sample prompts, and access notes", () => {
    render(<DevelopersPage />);

    expect(screen.getByRole("heading", { name: "Connect a game assistant" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open API documentation" })).toHaveAttribute("href", "http://localhost:3000/docs/");
    for (const tool of [
      "get_filter_options",
      "search_games",
      "get_games",
      "get_top_rated_games",
      "get_most_complex_games",
      "get_best_games_for_players",
      "get_overall_stats",
      "get_popular_categories",
      "list_reference_data",
      "get_reference_data",
    ]) {
      expect(screen.getByText(tool)).toBeInTheDocument();
    }
    expect(screen.getAllByText(/read-only/i)).toHaveLength(2);
    expect(screen.getByText(/60 requests per minute/i)).toBeInTheDocument();
    expect(screen.getByText(/blocked by the production CORS policy/i)).toBeInTheDocument();
    expect(screen.getByText(/cold start/i)).toBeInTheDocument();
  });

  it("copies the configured Claude Code command", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(<DevelopersPage />);

    const code = screen.getByRole("region", { name: "Claude Code setup" });
    fireEvent.click(within(code).getByRole("button", { name: "Copy command" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(
      "claude mcp add --transport http board-game-api http://localhost:3000/api/mcp",
    ));
    expect(within(code).getByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(within(code).getByLabelText("bash code sample")).toHaveAttribute("tabIndex", "0");
  });

  it("keeps the Claude Desktop JSON configuration collapsed by default", () => {
    render(<DevelopersPage />);

    const details = screen.getByText("Show JSON config").closest("details");
    expect(details).not.toHaveAttribute("open");
    expect(screen.getByText(/mcpServers/)).toBeInTheDocument();
  });
});

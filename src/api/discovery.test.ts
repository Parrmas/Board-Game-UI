import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getBestForPlayers,
  getMostComplex,
  getOverallStats,
  getPopularCategories,
  getTopRated,
} from "./discovery";

afterEach(() => vi.unstubAllGlobals());

describe("discovery endpoints", () => {
  it("uses the home and stats endpoint contracts", async () => {
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Response(JSON.stringify({ success: true, data: {} }), {
          status: 200,
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await getPopularCategories();
    await getTopRated();
    await getMostComplex();
    await getBestForPlayers(4);
    await getOverallStats();
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual(
      expect.arrayContaining([
        expect.stringContaining("/categories/popular?limit=6&page=1"),
        expect.stringContaining("/stats/top-rated?limit=6"),
        expect.stringContaining("/stats/most-complex?limit=6"),
        expect.stringContaining("/stats/best-for-players/4?limit=4"),
        expect.stringContaining("/stats/overall"),
      ]),
    );
  });
});

import { apiRequest } from "./client";
import type { GameDetail } from "./games";

export type PopularCategory = {
  bgg_id: number;
  name: string;
  gameCount: number;
};
export type OverallStats = {
  summary: {
    totalGames: number;
    totalDesigners: number;
    totalPublishers: number;
    totalCategories: number;
    totalMechanics: number;
    averageRating: number;
    averageComplexity: number;
    yearRange: { min: number; max: number };
  };
  players: { playerCount: number; gameCount: number }[];
  playtime: { range: string; gameCount: number }[];
  byYear: { year: number; gameCount: number }[];
};
type GameResults = { data: GameDetail[] };

export const getPopularCategories = () =>
  apiRequest<{ data: PopularCategory[]; totalCategory: number }>(
    "/categories/popular?limit=6&page=1",
  );
export const getTopRated = () =>
  apiRequest<GameResults>("/stats/top-rated?limit=6");
export const getMostComplex = () =>
  apiRequest<GameResults>("/stats/most-complex?limit=6");
export const getBestForPlayers = (players: number) =>
  apiRequest<GameResults>(`/stats/best-for-players/${players}?limit=4`);
export const getOverallStats = () => apiRequest<OverallStats>("/stats/overall");

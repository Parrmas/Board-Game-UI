# Games Catalogue M1a Implementation Plan

> **For agentic workers:** Use this plan task-by-task. Do not commit; the project instructions explicitly prohibit commits.

**Goal:** Build the `/games` name-search catalogue with URL pagination, API-backed cards, and complete loading, empty, and error states.

**Architecture:** Add typed game list/count functions to `src/api`, parse `page` and `name` in a pure tested helper, and let the route coordinate URL state and TanStack Query. Extend the existing card and add focused catalogue styling.

**Tech Stack:** React, TypeScript, React Router, TanStack Query, CSS Modules, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-18-games-catalogue-m1a-design.md`

## Global Constraints

- Query state is `page` and `name`; the controlled local search input is capped at 100 characters, trims and syncs by history replace after about 300 ms, restores from the URL, and resets page to 1 on change.
- Empty names are omitted from API parameters; search has a clear button.
- Fetch `/games/list` and `/games/count`, and derive numbered pagination from `data.total`.
- Keep previous page data visible during page changes.
- No filters, sort control, or later milestone work.
- Preserve flat warm design, accessible controls, card fallback, and reduced motion.
- Do not commit.

## Review Focus

- Invalid, repeated, or absent `page` query values must produce page 1; covered by URL parser tests.
- Empty and whitespace-only `name` must be omitted from API parameters; covered by API parameter tests.
- Typing, clearing, and browser query restoration must keep local input and URL synchronized; covered by route tests.
- A page change must not clear the previous grid while the next query is pending; covered by route tests if practical.
- Missing and broken art must render the game name fallback; covered by card test.
- Zero results and request failures must produce distinct empty and retryable error states; covered by route tests.

---

### Task 1: API types and URL query parsing

**Files:** Create `src/api/games.ts`, `src/api/games.test.ts`, `src/api/gameSearchParams.ts`, `src/api/gameSearchParams.test.ts`.

- [x] Test URL parsing for defaults, valid page/name, invalid pages, and repeated params.
- [x] Implement `parseGameSearchParams(search: string): { page: number; name: string }`.
- [x] Test `/games/list` and `/games/count` query construction and response typing.
- [x] Implement `getGames({ page, name, limit })` and `getGameCount({ name })` using `apiRequest` and URLSearchParams.
- [x] Run the focused tests.

### Task 2: Game cards

**Files:** Modify `src/components/GameCard.tsx` and `src/components/GameCard.module.css`; create `src/components/GameCard.test.tsx`.

- [x] Test linked title, metadata labels, and missing/broken-image fallback.
- [x] Extend card props with game id, players, time, and year; link the card to `/games/:id`.
- [x] Run the card test.

### Task 3: Catalogue route and states

**Files:** Create `src/features/games/GamesPage.tsx`, `src/features/games/GamesPage.module.css`, `src/features/games/GamesPage.test.tsx`; modify `src/App.tsx`.

- [x] Test URL-initialized search and page state, 300 ms debounced trimmed replace updates, input limit, clear action, pagination, loading, empty, and retryable error behavior.
- [x] Implement query-driven list/count fetching with previous-data retention and numbered pagination.
- [x] Add skeleton grid, empty checker strip, retry action, and accessible search/pagination controls.
- [x] Wire the route and run focused tests.

### Task 4: Verification

- [x] Run `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build`.
- [x] Resolve any failures caused by the implementation and rerun the affected checks.

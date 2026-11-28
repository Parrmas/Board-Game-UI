# M4: Home and stats

## Built behaviour

- `/` is a home page with a board game library statement and title search. A non-empty search submits to `/games?name=<encoded title>`; an empty search submits to `/games`. Category and player links use the M1b filter serializer.
- The home page shows six popular categories, six top-rated games, a player count selector (1–10) with four API recommendations, a link to browse games supporting that exact count, and collection totals. Each total wraps as a whole item. On mobile the home shelf uses the same one-column card layout and spacing as Browse; long missing-image names wrap inside the art tile. Below 600px, the player list is one column with a truncating name on the left and a non-wrapping rating on the right. The page has no horizontal scroll at 360px.
- `/stats` shows collection totals; player-count, playtime, and publication-year bar charts; and top-rated and most-complex game lists. Charts are inline SVG with a 360-unit viewBox, proportionally sized label/value columns, and a 520px maximum width. SVG text alternatives expose the values to assistive technology. At a 360px viewport the chart text scales to at least 11px; it is larger at 1280px. The year chart visualizes the latest 14 years when more are available; its text alternative includes all returned years. The year with the most games is highlighted red; when counts tie, the latest year is highlighted.
- The player chart displays sizes 1–10, followed by an `11+ players` row that uses only the API's value for 11, without summing the larger-count rows. It captions that a game counts once per size it supports. The year chart is left-aligned on desktop.
- Home and stats data use TanStack Query with a five-minute stale time. Shared API loading can show the existing “Waking the library” state. Endpoint failures use a shared retryable error message that refetches the affected query.

## URL and data contracts

- Popular categories: `GET /categories/popular?limit=6&page=1`, response `{ data: [{ bgg_id, name, gameCount }], totalCategory }`.
- Top rated and most complex: `GET /stats/top-rated?limit=6` and `GET /stats/most-complex?limit=6`, each returning `{ data: Game[] }`.
- Player recommendations: `GET /stats/best-for-players/:player_count?limit=4`, returning `{ data: Game[] }`.
- Overall: `GET /stats/overall`, with `summary`, `players[{playerCount,gameCount}]`, `playtime[{range,gameCount}]`, and `byYear[{year,gameCount}]`.
- The app API client unwraps the standard `{ success, data }` envelope.

## Key files

- `src/features/home/HomePage.tsx` and `HomePage.module.css`
- `src/features/stats/StatsPage.tsx` and `StatsPage.module.css`
- `src/api/discovery.ts`
- `src/components/QueryError.tsx` and `QueryError.module.css`
- `src/App.tsx`

## Tests

- `src/api/discovery.test.ts` checks the endpoint paths and query contracts.
- `src/features/home/HomePage.test.tsx` checks category/player filter URLs, title search, and empty search navigation.
- `src/features/stats/StatsPage.test.tsx` checks chart accessibility text, collection totals, latest-year tie-breaking, the 14-year slice, and player-count values/grouping.
- `src/components/GameCard.test.tsx` checks that a long missing-image name uses the responsive wrapping tile.

## Known limitations

- Home collections are limited to the API endpoint limits chosen above; there is no client-side sort or pagination for those shelves.
- The publication-year chart displays the latest 14 years visually to preserve label readability; earlier values remain in its text alternative.
- The API README links to live Swagger documentation. Its checked-in `swagger.json` currently contains only the root endpoint, so contracts were confirmed from the README, route JSDoc, and stats service/type implementation.

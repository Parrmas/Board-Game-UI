# The Border UI: project brief

A light, warm board game library front-end for the Board Game API (read its README and swagger first). Portfolio project: clear, small, well-built. Browse like a catalogue, not an e-commerce checkout and not a SaaS landing page.

## Stack and conventions

Vite + React + TypeScript (strict), React Router, TanStack Query, CSS Modules + `src/styles/tokens.css`. Fonts via Fontsource (Fraunces, Instrument Sans, IBM Plex Mono). Vitest + Testing Library. Dev server on port 3000. Env: `VITE_API_URL` (dev: `http://localhost:5000/api`). Docs link = API URL with `/api` replaced by `/docs/`. Logo is at `src/assets/logo.png`; use it as is, never redraw it.
Folders: `src/api` (client + typed endpoint functions), `src/features/<feature>`, `src/components`, `src/styles`, `src/routes`.

## API facts

- Success: `{ success: true, data }`; error: `{ success: false, message }`.
- Lists: `data.data`. Games list `GET /games/list?limit&page&name&min_players&max_players&min_playtime&max_playtime&min_rating&max_rating&min_complexity&max_complexity&categories&mechanics&designers&publishers` (id filters are comma-separated BGG ids; limit 1–50; sorted by name only; no sort option).
- `GET /games/count?<same filters>` → `data.total`. `GET /games/filter-options` → ranges. `GET /games/get/1,2,3`.
- Reference lists: `GET /categories|mechanics|designers|publishers/list?name&limit&page` (name search, max 100 chars) and `/get/:ids`; `GET /categories/popular?limit&page` → `data.data[{bgg_id,name,gameCount}]`, `data.totalCategory`.
- Stats: `/stats/overall`, `/stats/top-rated?limit`, `/stats/most-complex?limit`, `/stats/best-for-players/:n?limit`.
- Auth: `POST /auth/register`, `POST /auth/get-token` → `data.token`; refresh cookie is httpOnly and handled by the browser: every auth call uses `credentials: "include"`. `POST /auth/refresh-token` (no body) → new token; `POST /auth/invalidate-token`; `GET /auth/user`; `GET|POST|DELETE /auth/profile-games[/:bgg_id]` return the full saved games list.
- The API is on a free tier: the first request can take up to a minute. Show a "waking the library" state after 3 seconds of waiting.
- Games have `bgg_id, name, description, year_published, min/max_players, playing_time, min/max_playtime, min_age, image_url, thumbnail_url, average_rating, complexity_weight, categories[], mechanics[], designers[], publishers[]`.

## Auth rules

Access token lives in memory only (never localStorage). On app load call refresh to restore the session; on a 401 refresh once and retry, with one shared in-flight refresh. Logging in again elsewhere rotates the refresh session, so handle a failed refresh by showing the signed-out state quietly.

## Design system (locked)

- Colour tokens: paper `#F9F3E6`, card `#FFFBF4`, ink `#1C2B4B`, soft ink `#5E6679`, rule `#D8C9B0`, signal red `#B3302B`. Red appears at most once per screen as the active or primary thing (active filter chip, saved mark, the primary button). Ink does most of the work.
- Type: Fraunces (headings, game titles); Instrument Sans (body, UI); IBM Plex Mono small uppercase with letter-spacing for catalogue labels (PLAYERS, PLAYING TIME, YEAR), tabular figures for numbers.
- Shape: flat cards with a 1px rule border, radius 2px max, no shadows, no gradients. Box art is shown whole (object-fit: contain) on a flat tile. If `image_url` is missing or fails, show a flat paper-tone tile with the game name in Fraunces.
- Texture: a thin checkerboard strip (from `repeating-conic-gradient`) only on section dividers and empty states. Nothing else decorative.
- Motion: minimal (hover on cards, mobile filter drawer, a small die-roll loader). Respect `prefers-reduced-motion`.
- Never: purple gradients, glossy blobs, stock photography, everything-rounded friendliness, icon-grid rows, Inter or system-only fonts, evenly distributed colourful palettes, emoji, generic "AI-landing-page" sections.
- Accessible: real buttons and links, visible focus rings in ink, 4.5:1 text contrast, labelled inputs, icon buttons with aria-labels. Works from 360px up.

## Working agreement

Do exactly the milestone asked, nothing from later ones. Keep it small and readable. Add tests for logic (API client, URL-to-filter parsing, auth refresh). Run `npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run build` before you stop. Do not commit. End with a short summary and anything I should decide.

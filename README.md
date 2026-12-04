# The Border

A warm catalogue for a board game library, built as the front end for the [Board Game API](https://github.com/Parrmas/Board-Game-API), which also ships a read-only MCP server so an AI assistant can search the collection.

[![CI](https://github.com/Parrmas/Board-Game-UI/actions/workflows/ci.yml/badge.svg)](https://github.com/Parrmas/Board-Game-UI/actions/workflows/ci.yml)

**Live demo:** [The Border](https://theborder.vercel.app/) · [API docs](https://the-border-bg-api.onrender.com/docs/)

## Why this exists

The Board Game API is a backend with no face. This UI makes the collection browsable like a printed catalogue, and the `/developers` page shows how to connect an AI assistant to the same data through the API's MCP server.

## Screenshots

![Home page at desktop width](docs/screenshots/home-desktop.png)

![Browse page with filters at desktop width](docs/screenshots/browse-desktop.png)

![Browse page at 360px](docs/screenshots/browse-mobile-360.png)

## What it includes

- Home search, popular categories, top-rated games, player recommendations, and collection totals.
- A filterable, shareable game catalogue at `/games`, with game detail pages at `/games/:id`.
- Sign-in and registration, plus a saved-game shelf. The access token is held in memory only (never `localStorage`), and sessions are restored on load through the API's httpOnly refresh-token cookie.
- Collection charts and rankings at `/stats`.
- MCP setup instructions, a tool reference, and example prompts at `/developers`.

The app uses the API response envelope `{ success, data }`; list endpoints expose their rows in `data.data`. The API uses a free hosting tier, so the first request after inactivity can take up to a minute to wake.

## Design

- A light, warm, printed-catalogue look: paper-coloured background, navy ink, and a single red accent used at most once per screen.
- Fraunces for headings, Instrument Sans for body text, and IBM Plex Mono for small catalogue labels.
- Flat cards with 1px borders, box art shown whole, and a fallback tile when an image is missing.
- Charts are hand-built SVG with text alternatives, with no chart library.
- Minimal motion that respects `prefers-reduced-motion`, visible focus rings, and layouts that work from 360px up.

## Stack

Vite, React, strict TypeScript, React Router, TanStack Query, CSS Modules with a shared design-token stylesheet, Fontsource fonts, Vitest, and Testing Library.

## Local development

Requires Node.js `^20.19.0` or `>=22.12.0`, npm, and a running Board Game API (see its [setup instructions](https://github.com/Parrmas/Board-Game-API#getting-started)). Copy `.env.example` to `.env` and set `VITE_API_URL` to the API base URL (including `/api`, without a trailing slash).

```sh
npm install
npm run dev
```

The UI dev server listens on port 5000. For a local API on port 3000, set its `CORS_WHITELIST` to `http://localhost:5000`.

## Commands

- `npm run lint` — run ESLint.
- `npx tsc --noEmit` — check TypeScript types.
- `npm test` — run Vitest.
- `npm run build` — type-check and create the production bundle in `dist/`.
- `npm run preview` — serve the production bundle locally.

## Deployment

The live site is a static build hosted on Vercel. Any static host works if it rewrites unknown routes to `/index.html`, so direct visits to routes such as `/games/13` and `/developers` load the SPA. Set `VITE_API_URL` to the production API base URL at build time. The API's production `CORS_WHITELIST` must include the exact UI site origin, and the site must use HTTPS for the browser to send the cross-site refresh cookie.

## Project structure

- `src/api/` — API client, endpoint functions, and URL helpers.
- `src/components/` — shared shell, game cards, and query feedback.
- `src/features/` — home, catalogue, stats, game detail, and auth pages.
- `src/routes/` — developer guide and visual style reference.
- `src/styles/` — global styles and design tokens.
- `docs/` — milestone implementation notes.

## License

MIT

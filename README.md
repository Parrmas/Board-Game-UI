# The Border

A light, warm catalogue front-end for the [Board Game API](https://github.com/Parrmas/Board-Game-API), with [live Swagger docs](https://the-border-bg-api.onrender.com/docs/).

## Screenshots

Screenshots are to be added.

![Browse, desktop](docs/screenshots/browse-desktop.png)

![Browse with filters, desktop](docs/screenshots/filters-desktop.png)

![Browse, 360px mobile](docs/screenshots/browse-mobile-360.png)

## What it does now

The built app includes the shared page shell and catalogue (M0, M1a, M1b). Browse the API-backed game catalogue with live name search and numbered pagination. Filter by players, playing time, rating, complexity, category, mechanic, designer, and publisher. Search, page, and filter state is held in the URL, so catalogue views can be shared. Filters appear in a desktop rail and a drawer below 900px. Controls support keyboard interaction, and the layout works from 360px wide.

Game cards link to a placeholder detail route; detail behavior is planned.

## Tech stack

Vite, React, TypeScript (strict), React Router, TanStack Query, CSS Modules with design tokens, Fontsource fonts (Fraunces, Instrument Sans, IBM Plex Mono), Vitest, and Testing Library.

## Getting started

### Prerequisites

- Node.js `^20.19.0` or `>=22.12.0` for Vite 7. The UI `package.json` does not pin a Node version; the API README lists Node.js 18+.
- npm
- A running Board Game API and its MongoDB connection. See the [API README](https://github.com/Parrmas/Board-Game-API#readme) for API setup and required secrets.

### Run the API

Follow the [API README](https://github.com/Parrmas/Board-Game-API#readme). For local UI development, configure the API to listen on port 3000 (`PORT=3000`) and allow the UI origin with `CORS_WHITELIST=http://localhost:5000`. The API requires `MONGO_URI`, `JWT_SECRET`, and `REFRESH_TOKEN_SECRET`.

### Run the UI

From this repository root:

```sh
npm install
```

Set the API base URL in `.env` (no trailing slash):

```env
VITE_API_URL=http://localhost:3000/api
```

Start the UI on port 5000:

```sh
npm run dev
```

The UI reads `VITE_API_URL`; when unset, its API client defaults to `http://localhost:5000/api`.

## Scripts

- `npm run dev` — start Vite on port 5000.
- `npm run build` — type-check and build for production.
- `npm run lint` — run ESLint.
- `npm test` — run Vitest once.
- `npm run preview` — preview the production build.

## Project structure

- `src/api/` — API client, endpoint functions, and URL helpers.
- `src/assets/` — static assets, including the logo.
- `src/components/` — shared shell, game cards, and loading components.
- `src/features/games/` — catalogue, filters, and related helpers and tests.
- `src/routes/` — placeholder routes and the styles reference page.
- `src/styles/` — global styles and design tokens.
- `src/test/` — shared test setup.

## Notes

The API uses a free hosting tier. Its first request after inactivity can take up to a minute; the UI shows a “Waking the library” state after about 3 seconds.

## Roadmap

- M2: Game detail — **Planned**
- M3: Sign-in and My Shelf — **Planned**
- M4: Home and stats — **Planned**
- M5: Developers page and polish — **Planned**

## Credits and licence

- API: [Board Game API](https://github.com/Parrmas/Board-Game-API).
- Licence: **TODO — confirm the intended licence.** A `LICENSE` file is present in this repository.

# M2: Game detail

## Behaviour

`/games/:id` loads one game by BGG ID. The page shows box art with a card-coloured name fallback, quick-look values, the description, and linked categories, mechanics, designers, and publishers. Reference links open Browse with that ID filter and have 44px minimum height. The back link returns to the Browse URL captured when opening a game card; without location state it returns to `/games`. The save button displays “Sign in to save” in a polite live region. Invalid or missing games show a not-found state with a Browse link; other load errors can be retried.

The detail column is capped at 820px as a deliberate reading width and shares the shell’s left edge. On desktop, box art and Quick look stretch to aligned heights; on narrow screens they remain stacked with art above Quick look.

## URL and data contracts

- Detail data: `GET /games/get/:id`; the API client unwraps its success envelope and the endpoint returns `{ data: GameDetail[] }`.
- Browse links use M1b `serializeGameSearchParams`, with a single reference BGG ID in the matching `categories`, `mechanics`, `designers`, or `publishers` query parameter.
- Return navigation is carried in React Router location state as `returnTo`, preserving the Browse pathname and query without changing the detail URL.

## Key files

- `src/api/games.ts` — `GameDetail` and `getGame`.
- `src/features/games/GameDetailPage.tsx` and `.module.css` — detail UI and responsive layout.
- `src/components/GameCard.tsx` — carries the Browse URL into detail navigation.
- `src/App.tsx` — connects `/games/:id` to the detail page.
- `src/features/games/GameDetailPage.test.tsx`, `src/api/games.test.ts` — route and endpoint tests, including save feedback, both return-link cases, image fallback paths, and not-found navigation.

## Known limitations

Saving is a sign-in stub; authentication and shelf writes are not part of M2. Direct detail visits return to the unfiltered `/games` catalogue because no previous Browse state exists.

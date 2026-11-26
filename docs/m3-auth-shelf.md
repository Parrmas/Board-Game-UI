# M3: Sign-in and shelf

## Behaviour

- The access token stays in module memory. On load, the app exchanges the httpOnly refresh cookie for an access token, then requests the current user. A failed refresh, including HTTP 429, leaves the app signed out without a refresh loop.
- Login and registration share a limit of 10 requests per 15 minutes per IP. Refresh has its own limit of 60 per 15 minutes. A refresh 401, 403, or 429 clears the session; a network error or server error leaves an existing access token intact.
- Authenticated requests carry a bearer token. A 401 triggers one shared refresh request and one retry. Login and registration use `/auth/get-token` and `/auth/register`; the sign-in page supports both modes with inline validation for email, username (3–30 characters), password (8+ characters), first name, and last name.
- The header shows the signed-in username and sign-out action. Signed-out shelf visits redirect through sign-in and return to `/shelf`; signed-out save clicks return to the same game.
- Save controls optimistically update marks from `GET /auth/user.savedGameIds`. `POST` and `DELETE /auth/profile-games/:bgg_id` reconcile the user ids and shelf data from the returned full saved-game list, and restore prior cache values on failure.
- `/shelf` renders saved games with the catalogue card grid and mobile rows, plus an empty state.

## URL and data contracts

- API base is `VITE_API_URL`; auth requests include browser credentials for the refresh cookie.
- Login body: `{ email, password }`; registration body: `{ email, password, username, firstName, lastName }`.
- Current user: `GET /auth/user` → user object with `username` and `savedGameIds: number[]`.
- Shelf: `GET /auth/profile-games` → saved game array. Mutations return that array.
- User destinations are kept in router location state during sign-in; no credentials or access token are written to browser storage.

## Key files

- `src/api/client.ts`, `src/api/auth.ts`
- `src/features/auth/AuthProvider.tsx`, `SignInPage.tsx`, `ShelfPage.tsx`, `useSavedGame.ts`
- `src/components/AppShell.tsx`, `src/components/GameCard.tsx`
- `src/features/games/GameDetailPage.tsx`

## Tests and limitations

- `src/api/client.test.ts` covers shared refresh, request retry with the refreshed token, and quiet handling of a rate-limited refresh.
- Two tabs refreshing at the same time can revoke the refresh session because the API rotates the cookie. The app does not include password reset, email verification, or cross-tab token synchronization. Registration signs in immediately after a successful registration response.

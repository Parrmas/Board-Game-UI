# M1b filters

## 1. Overview

Filters narrow the game catalogue by player count, playtime, rating, complexity, category, mechanic, designer, and publisher. The search-by-name field sits in the catalogue header. Filters render as a left rail on desktop; at widths of 900px and below, the rail is hidden and opened as a drawer from the results column.

## 2. URL contract

The catalogue reads and writes query parameters with `parseGameSearchParams` and `serializeGameSearchParams`. Numeric values must be non-negative; malformed values are ignored. Names are trimmed when written and capped at 100 characters. `page` is a positive integer, defaults to 1, and page 1 is omitted. ID lists are comma-separated BGG IDs; parsing removes invalid IDs and duplicates.

| Filter | URL keys / format |
| --- | --- |
| Players | `min_players`, `max_players` (number input sets both to the same value) |
| Time | `min_playtime`, `max_playtime` (minutes) |
| Rating | `min_rating`, `max_rating` |
| Complexity | `min_complexity`, `max_complexity` |
| Category / mechanic / designer / publisher | `categories`, `mechanics`, `designers`, `publishers` (comma-separated IDs) |
| Name / page | `name` (text), `page` (integer) |

When filter-option bounds are available, unchanged full-range endpoints are omitted. This applies to time, rating, and complexity. If bounds are not yet loaded, serialization cannot recognize full-range endpoints and may include them.

Examples:

- `/games?min_players=4&max_players=4`
- `/games?min_playtime=60&max_playtime=120&min_rating=7.2`
- `/games?page=2&name=Azul&categories=12,45&designers=91`

## 3. Range controls

`/games/filter-options` supplies player, playtime, rating, and complexity bounds. The controls use those bounds; rating and complexity bounds are rounded outward to tenths (`floor(min × 10)`, `ceil(max × 10)`) so the rounded range includes the API range. Playtime sliders stop at 300 when the API maximum is higher. At the 300 slider endpoint, the maximum is cleared, so the request omits `max_playtime` (no artificial `300` cap is sent); the UI labels this endpoint “300+ minutes.” The text maximum can still be typed directly.

Text fields keep a draft string while typing and commit on blur or Enter. Commas are accepted as decimal separators; blank or invalid input resets to the applicable bound. Values are clamped so the min and max cannot cross. Slider keys are Arrow keys (one step), Page Up/Down (ten steps), Home, and End.

## 4. Typeahead pickers

Category, mechanic, designer, and publisher searches debounce for 300ms, trim input, and cap it at 100 characters. Search requests ask for at most 20 results. Selected names are restored by querying the corresponding `/get/:ids` endpoint; while unresolved, chips show “Loading…”, then a missing name falls back to its numeric ID.

Arrow Down/Up move the active option (wrapping at either end); Enter selects it. Escape closes the suggestion list while leaving the typed text. Tab closes the list. Backspace on an empty search removes the last selected ID. Selecting an option clears the search and returns focus to its input.

ARIA uses a `combobox` input with `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, and `aria-activedescendant`; suggestions use `listbox` and `option` roles. Result announcements use a polite live region.

## 5. Drawer behaviour

The mobile drawer starts with a draft copy of URL filters. “Show N games” commits pending number-field drafts, writes the draft filters to the URL, resets the page to 1, and closes. The displayed count uses a count request for the draft filters, falling back to the current result count until it arrives. Close button, scrim, and Escape discard edits. Opening focuses the Filters heading; closing returns focus to the Filters button. The drawer locks body scrolling and cycles Tab/Shift+Tab across its enabled buttons and inputs.

## 6. Chips and counts

Active range endpoints are combined into one chip (`Time: 60-120 min`, `Rating: 7.0-9.0`); one-sided ranges use `+` or `up to`. Full-range endpoints are excluded when options are loaded. Reference chips resolve selected IDs to names and join multiple names with commas, falling back to IDs; unresolved lookups show “Loading…”. Players display as `Players: N`; name has its own `Name: …` chip. Removing a chip removes its whole filter group (both player bounds or both range endpoints). “Clear all” also clears name.

Without active filters, count copy is “N game(s) in the library.” With filters, it is “1 game matches” for one and “N games match” otherwise. A name search counts as an active filter.

## 7. Key files

- `src/features/games/GamesPage.tsx` — URL synchronization, search, chips, count queries, and drawer lifecycle.
- `src/features/games/FilterRail.tsx` — range controls, typeaheads, drawer interactions, and accessibility behavior.
- `src/features/games/RangeNumberInput.tsx` — draft-string editing and commit behavior.
- `src/api/gameSearchParams.ts` — URL parsing, serialization, and outward bound rounding.
- `src/api/games.ts` — filter options, counts, games, and reference API calls.
- `src/features/games/rangeDraft.ts` — numeric draft parsing.
- `src/features/games/sliderKeyboard.ts` — slider key step calculation.
- `src/features/games/filterChips.ts` — chip labels and reference-name fallbacks.
- `src/features/games/gameCountLabel.ts` — result-count wording.
- `src/features/games/GamesPage.module.css`, `FilterRail.module.css` — responsive rail/drawer styling.

## 8. Tests

Tests cover URL parsing/serialization, invalid and duplicate IDs, omitted full ranges, outward rounding, slider-key calculations, range draft parsing/commit/clamping, chip formatting/fallbacks, count wording, and catalogue integration for URL sync, drawer apply/discard, and keyboard typeahead selection. They do not directly test the drawer’s Tab focus cycle/body-scroll lock, every picker key path (notably Backspace and Tab), live ARIA announcements, or slider DOM keyboard interaction.

## 9. Known limitations and decisions

- The players control is a single exact-count input, represented as equal min/max values; the player-option range is used for input bounds.
- Desktop filter edits update the URL after 300ms; drawer edits remain staged until applied.
- Reference IDs remain in the URL even if a name lookup fails; the chip shows the ID.
- Full-range omission depends on loaded filter options, so an early URL write can include unchanged bounds.

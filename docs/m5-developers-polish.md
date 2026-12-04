# M5: Developers and polish

## Built behaviour

- `/developers` links to the Swagger URL derived from `VITE_API_URL`, shows copyable Claude Code and Claude Desktop MCP commands, and keeps the Claude Desktop JSON config collapsed until requested.
- The page lists the ten public MCP tools, sample prompts, and notes on read-only access, no authentication, rate limits, production CORS, and free-tier cold starts.
- Route titles update with navigation. Focus indicators use ink across interactive controls. Code blocks and the tool reference adapt to narrow screens; the tool table becomes stacked rows on mobile.
- API error panels share the retry control; empty and pending states remain distinct. Home, Browse, stats, detail, and shelf sections retain their page-specific empty/loading copy.
- `README.md` includes screenshot placeholders, setup instructions, and static-host routing and cookie requirements. `.env.example` documents the local API base URL.

## URL and data contracts

- The page reads `VITE_API_URL` (default `http://localhost:5000/api`), removes trailing slashes, and appends `/mcp` for both client commands. Swagger points to the same host's `/docs/` path via the API URL helper.
- MCP connection uses stateless Streamable HTTP. The public tools are read-only, require no authentication, and are rate-limited to 60 requests per minute per IP.
- Static hosting must rewrite application routes to `/index.html`; production API CORS must allow the exact UI origin, and the deployed UI must use HTTPS for the cross-site refresh cookie.

## Key files

- `src/routes/DevelopersPage.tsx` and `DevelopersPage.module.css`
- `src/components/AppShell.tsx` and `AppShell.test.tsx`
- `src/components/QueryError.tsx`
- `src/styles/global.css`
- `README.md` and `.env.example`

## Tests

- `src/routes/DevelopersPage.test.tsx` checks endpoint-derived links and commands, copy behavior, tool and note content, and the collapsed config.
- `src/components/AppShell.test.tsx` checks titles for all app routes.
- The existing suite covers catalogue URL behavior, API calls, auth, home, and stats.

## Known limitations

- The API repository's checked-in Swagger schema currently documents only its root path; the live Swagger page contains the full API documentation.
- Screenshot paths in the README are placeholders; no captures are included.
- This UI does not proxy browser MCP requests; production browser MCP clients are blocked by the API's CORS policy.

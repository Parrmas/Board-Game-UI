import { useState } from "react";
import { getSwaggerUrl } from "../api/url";
import styles from "./DevelopersPage.module.css";

const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(
  /\/+$/,
  "",
);
const mcpUrl = `${apiUrl}/mcp`;

const tools = [
  ["get_filter_options", "Read the available player, time, rating, and complexity ranges."],
  ["search_games", "Search the catalogue by name and optional filters."],
  ["get_games", "Fetch full game records by BGG id."],
  ["get_top_rated_games", "List games with the highest average ratings."],
  ["get_most_complex_games", "List games with the highest complexity."],
  ["get_best_games_for_players", "Find highly rated games for a player count."],
  ["get_overall_stats", "Read collection totals and distributions."],
  ["get_popular_categories", "List categories with the most games."],
  ["list_reference_data", "Search and page through reference records."],
  ["get_reference_data", "Fetch reference records by BGG id."],
] as const;

const claudeDesktopConfig = JSON.stringify(
  {
    mcpServers: {
      "board-game-api": {
        command: "npx",
        args: ["mcp-remote", mcpUrl],
      },
    },
  },
  null,
  2,
);

export function DevelopersPage() {
  return (
    <article className={styles.page}>
      <header className={styles.intro}>
        <p className={styles.kicker}>The Border / For developers</p>
        <h1>Connect a game assistant</h1>
        <p>
          The Border is a board game library. Connect its read-only MCP server to
          search games and explore collection statistics from an assistant.
        </p>
        <a
          className={styles.docsLink}
          href={getSwaggerUrl(apiUrl)}
          target="_blank"
          rel="noreferrer"
        >
          Open API documentation
        </a>
      </header>

      <section className={styles.section} aria-labelledby="setup-title">
        <h2 id="setup-title">Set up MCP</h2>
        <p>Use the endpoint configured for this site: {mcpUrl}</p>
        <CopyCode
          title="Claude Code setup"
          code={`claude mcp add --transport http board-game-api ${mcpUrl}`}
          buttonLabel="Copy command"
        />
        <div className={styles.desktopSetup}>
          <h3>Claude Desktop</h3>
          <CopyCode
            title="Claude Desktop command"
            code={`npx mcp-remote ${mcpUrl}`}
            buttonLabel="Copy command"
          />
          <details className={styles.config}>
            <summary>Show JSON config</summary>
            <CopyCode
              title="Claude Desktop JSON configuration"
              code={claudeDesktopConfig}
              buttonLabel="Copy config"
              language="json"
            />
          </details>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="tools-title">
        <h2 id="tools-title">Available tools</h2>
        <div className={styles.tableWrap}>
          <table className={styles.toolTable}>
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              {tools.map(([name, description]) => (
                <tr key={name}>
                  <th scope="row" data-label="Tool">
                    <code>{name}</code>
                  </th>
                  <td data-label="What it does">{description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="prompts-title">
        <h2 id="prompts-title">Try asking</h2>
        <ul className={styles.prompts}>
          <li>Find two-player games by Reiner Knizia under 60 minutes.</li>
          <li>What are the best games for exactly five players?</li>
          <li>Which game has the highest complexity?</li>
          <li>How many games are in the collection?</li>
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="notes-title">
        <h2 id="notes-title">Notes</h2>
        <ul className={styles.notes}>
          <li>The MCP tools are read-only and require no authentication.</li>
          <li>Requests are limited to 60 requests per minute per IP address.</li>
          <li>Browser MCP clients are blocked by the production CORS policy.</li>
          <li>The free hosting tier may take up to a minute to cold start.</li>
        </ul>
      </section>
    </article>
  );
}

function CopyCode({
  title,
  code,
  buttonLabel,
  language = "bash",
}: {
  title: string;
  code: string;
  buttonLabel: string;
  language?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }

  return (
    <div
      className={`${styles.codeBlock}${language === "bash" ? ` ${styles.commandBlock}` : ""}`}
      role="region"
      aria-label={title}
    >
      <pre tabIndex={0} aria-label={`${language} code sample`}>
        <code className={`language-${language}`}>{code}</code>
      </pre>
      <button className={styles.copyButton} type="button" onClick={() => void copy()}>
        {copied ? "Copied" : buttonLabel}
      </button>
      <span className={styles.srOnly} aria-live="polite">
        {copyFailed ? "Could not copy. Select the code to copy it." : copied ? "Copied to clipboard." : ""}
      </span>
    </div>
  );
}

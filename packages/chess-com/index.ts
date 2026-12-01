import { decodeJson, defineApp, json, number, object, query, router, string } from "apps";
import { icons } from "./icon.js";

const base = "https://api.chess.com/pub";
const headers = { Accept: "application/json", "User-Agent": "Tama/1.0" };

export default defineApp({ user: { accounts: {} }, icons }, async ({ signal }) => ({
  tools: router(
    {
      getPlayer: query(
        {
          description: "Get a Chess.com player's public profile, title, followers, and country.",
          input: object({ username: string() }),
        },
        async ({ fetch }, { username }) =>
          decodeJson(
            await fetch(`${base}/player/${encodeURIComponent(username.toLowerCase())}`, {
              signal,
              headers,
            }),
            json(),
          ),
      ),
      getPlayerStats: query(
        {
          description:
            "Get a Chess.com player's ratings, best ratings, and win/loss/draw records across bullet, blitz, rapid, daily, and tactics.",
          input: object({ username: string() }),
        },
        async ({ fetch }, { username }) =>
          decodeJson(
            await fetch(`${base}/player/${encodeURIComponent(username.toLowerCase())}/stats`, {
              signal,
              headers,
            }),
            json(),
          ),
      ),
      getCurrentGames: query(
        {
          description: "Get a player's active ongoing Daily Chess games.",
          input: object({ username: string() }),
        },
        async ({ fetch }, { username }) =>
          decodeJson(
            await fetch(`${base}/player/${encodeURIComponent(username.toLowerCase())}/games`, {
              signal,
              headers,
            }),
            json(),
          ),
      ),
      getGameArchives: query(
        {
          description: "List all monthly archive URLs for a Chess.com player's completed games.",
          input: object({ username: string() }),
        },
        async ({ fetch }, { username }) =>
          decodeJson(
            await fetch(
              `${base}/player/${encodeURIComponent(username.toLowerCase())}/games/archives`,
              { signal, headers },
            ),
            json(),
          ),
      ),
      getMonthlyGames: query(
        {
          description:
            "Fetch all completed games (with PGNs, accuracies, and ratings) for a player in a given year and month (1-12).",
          input: object({ username: string(), year: number(), month: number() }),
        },
        async ({ fetch }, { username, year, month }) =>
          decodeJson(
            await fetch(
              `${base}/player/${encodeURIComponent(username.toLowerCase())}/games/${year}/${String(month).padStart(2, "0")}`,
              { signal, headers },
            ),
            json(),
          ),
      ),
      getLeaderboards: query(
        {
          description: "Get Chess.com global leaderboards across live blitz, bullet, rapid, and daily.",
          input: object({}),
        },
        async ({ fetch }) =>
          decodeJson(await fetch(`${base}/leaderboards`, { signal, headers }), json()),
      ),
      getDailyPuzzle: query(
        {
          description: "Get today's Chess.com daily puzzle (FEN, PGN, title, and URL).",
          input: object({}),
        },
        async ({ fetch }) => decodeJson(await fetch(`${base}/puzzle`, { signal, headers }), json()),
      ),
      getRandomPuzzle: query(
        {
          description: "Get a random Chess.com puzzle.",
          input: object({}),
        },
        async ({ fetch }) =>
          decodeJson(await fetch(`${base}/puzzle/random`, { signal, headers }), json()),
      ),
    },
    {
      title: "Chess.com",
      description:
        "Chess.com Published-Data API: player profiles, ratings, monthly game archives with PGNs, leaderboards, and daily puzzles.",
      icons,
    },
  ),
}));

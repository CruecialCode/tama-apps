import { decodeJson, defineApp, json, number, object, query, router, string } from "apps";
import { icons } from "./icon.js";

const base = "https://www.speedrun.com/api/v1";
const headers = { Accept: "application/json", "User-Agent": "Tama/1.0" };

export default defineApp({ user: { accounts: {} }, icons }, async ({ signal }) => ({
  tools: router(
    {
      searchGames: query(
        {
          description: "Search Speedrun.com games by name.",
          input: object({ name: string(), max: number().optional() }),
        },
        async ({ fetch }, { name, max = 10 }) =>
          decodeJson(
            await fetch(`${base}/games?name=${encodeURIComponent(name)}&max=${max}`, {
              signal,
              headers,
            }),
            json(),
          ),
      ),
      getGame: query(
        {
          description: "Get game metadata and embedded categories for a Speedrun.com game ID or abbreviation.",
          input: object({ gameId: string() }),
        },
        async ({ fetch }, { gameId }) =>
          decodeJson(
            await fetch(`${base}/games/${encodeURIComponent(gameId)}?embed=categories,platforms`, {
              signal,
              headers,
            }),
            json(),
          ),
      ),
      getLeaderboard: query(
        {
          description:
            "Get the top world-record leaderboard for a game ID and category ID (with runner names embedded).",
          input: object({ gameId: string(), categoryId: string(), top: number().optional() }),
        },
        async ({ fetch }, { gameId, categoryId, top = 10 }) =>
          decodeJson(
            await fetch(
              `${base}/leaderboards/${encodeURIComponent(gameId)}/category/${encodeURIComponent(categoryId)}?top=${top}&embed=players`,
              { signal, headers },
            ),
            json(),
          ),
      ),
      getUser: query(
        {
          description: "Look up a Speedrun.com runner profile by username or user ID.",
          input: object({ user: string() }),
        },
        async ({ fetch }, { user }) =>
          decodeJson(
            await fetch(`${base}/users/${encodeURIComponent(user)}`, { signal, headers }),
            json(),
          ),
      ),
      getUserPersonalBests: query(
        {
          description: "Get a Speedrun.com runner's personal best times across games and categories.",
          input: object({ user: string(), top: number().optional() }),
        },
        async ({ fetch }, { user, top = 20 }) =>
          decodeJson(
            await fetch(
              `${base}/users/${encodeURIComponent(user)}/personal-bests?top=${top}&embed=game,category`,
              { signal, headers },
            ),
            json(),
          ),
      ),
      getRecentRuns: query(
        {
          description: "List recently submitted or verified runs on Speedrun.com, optionally filtered by game ID.",
          input: object({
            gameId: string().optional(),
            status: string().optional(),
            max: number().optional(),
          }),
        },
        async ({ fetch }, { gameId, status = "verified", max = 20 }) => {
          const params = new URLSearchParams({
            status,
            orderby: "verify-date",
            direction: "desc",
            max: String(max),
            embed: "game,category,players",
          });
          if (gameId) params.set("game", gameId);
          return decodeJson(
            await fetch(`${base}/runs?${params.toString()}`, { signal, headers }),
            json(),
          );
        },
      ),
    },
    {
      title: "Speedrun.com",
      description:
        "Speedrun.com API v1: search games, categories, world-record leaderboards, runner profiles, personal bests, and recent runs.",
      icons,
    },
  ),
}));

import {
  accountRouter,
  decodeJson,
  defineApp,
  defineProvider,
  json,
  number,
  object,
  query,
  router,
  secrets,
  string,
} from "apps";
import { icons } from "./icon.js";

const base = "https://open.faceit.com/data/v4";

const faceit = defineProvider({
  name: "FACEIT",
  hosts: ["open.faceit.com"],
  auth: {
    apiKey: secrets({
      label: "Server API key",
      guide:
        "Create a FACEIT App and Server-side API key at [developers.faceit.com](https://developers.faceit.com) and paste it below.",
      fields: object({
        apiKey: string({ minLength: 1, title: "FACEIT API key" }),
      }),
    }),
  },
  async health({ account, fetch, signal }) {
    const response = await fetch(`${base}/games?limit=1`, {
      signal,
      headers: { Authorization: `Bearer ${account.fields.apiKey}`, Accept: "application/json" },
    });
    await decodeJson(response, object({ items: json() }));
  },
});

type Account = { fields: { apiKey: string } };
const hdrs = (account: Account) => ({
  Authorization: `Bearer ${account.fields.apiKey}`,
  Accept: "application/json",
});

const faceitTools = (account: Account, signal: AbortSignal) =>
  router({
    getPlayerByNickname: query(
      {
        description:
          "Look up a FACEIT player by nickname to get their player ID, country, CS2 ELO, and FACEIT skill level.",
        input: object({ nickname: string(), game: string().optional() }),
      },
      async ({ fetch }, { nickname, game }) => {
        const params = new URLSearchParams({ nickname });
        if (game) params.set("game", game);
        return decodeJson(
          await fetch(`${base}/players?${params.toString()}`, { signal, headers: hdrs(account) }),
          json(),
        );
      },
    ),
    getPlayerStats: query(
      {
        description:
          "Get lifetime and per-map FACEIT stats (K/D, HS%, win rate, recent results) for a player ID and game (default cs2).",
        input: object({ playerId: string(), gameId: string().optional() }),
      },
      async ({ fetch }, { playerId, gameId = "cs2" }) =>
        decodeJson(
          await fetch(
            `${base}/players/${encodeURIComponent(playerId)}/stats/${encodeURIComponent(gameId)}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getPlayerHistory: query(
      {
        description: "Get recent FACEIT match history for a player ID and game (default cs2).",
        input: object({
          playerId: string(),
          game: string().optional(),
          limit: number().optional(),
          offset: number().optional(),
        }),
      },
      async ({ fetch }, { playerId, game = "cs2", limit = 20, offset = 0 }) =>
        decodeJson(
          await fetch(
            `${base}/players/${encodeURIComponent(playerId)}/history?game=${encodeURIComponent(game)}&limit=${limit}&offset=${offset}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getMatch: query(
      {
        description: "Get match overview, teams, map veto, and result for a FACEIT match ID.",
        input: object({ matchId: string() }),
      },
      async ({ fetch }, { matchId }) =>
        decodeJson(
          await fetch(`${base}/matches/${encodeURIComponent(matchId)}`, {
            signal,
            headers: hdrs(account),
          }),
          json(),
        ),
    ),
    getMatchStats: query(
      {
        description: "Get full scoreboard and per-player statistics for a completed FACEIT match.",
        input: object({ matchId: string() }),
      },
      async ({ fetch }, { matchId }) =>
        decodeJson(
          await fetch(`${base}/matches/${encodeURIComponent(matchId)}/stats`, {
            signal,
            headers: hdrs(account),
          }),
          json(),
        ),
    ),
    getRankings: query(
      {
        description: "Get regional FACEIT leaderboard rankings (e.g., gameId cs2, region NA or EU).",
        input: object({
          gameId: string().optional(),
          region: string().optional(),
          limit: number().optional(),
          offset: number().optional(),
        }),
      },
      async ({ fetch }, { gameId = "cs2", region = "NA", limit = 20, offset = 0 }) =>
        decodeJson(
          await fetch(
            `${base}/rankings/games/${encodeURIComponent(gameId)}/regions/${encodeURIComponent(region)}?limit=${limit}&offset=${offset}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    searchPlayers: query(
      {
        description: "Search FACEIT players by nickname prefix.",
        input: object({ nickname: string(), game: string().optional(), limit: number().optional() }),
      },
      async ({ fetch }, { nickname, game, limit = 10 }) => {
        const params = new URLSearchParams({ nickname, limit: String(limit) });
        if (game) params.set("game", game);
        return decodeJson(
          await fetch(`${base}/search/players?${params.toString()}`, {
            signal,
            headers: hdrs(account),
          }),
          json(),
        );
      },
    ),
  });

export default defineApp(
  { user: { accounts: { faceit: faceit.many() } }, icons },
  async ({ user, signal }) => ({
    tools: router(
      await accountRouter(user?.accounts.faceit ?? [], (account) => faceitTools(account, signal), {
        signal,
      }),
      {
        title: "FACEIT",
        description:
          "FACEIT Data API v4: player lookup, CS2 ELO and skill level, match history, scoreboards, and regional leaderboards.",
        icons,
      },
    ),
  }),
);

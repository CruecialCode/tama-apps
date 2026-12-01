import {
  accountRouter,
  decodeJson,
  defineApp,
  defineProvider,
  json,
  number,
  oauth2,
  object,
  query,
  router,
  secrets,
  string,
} from "apps";
import { icons } from "./icon.js";

const base = "https://lichess.org/api";

const lichess = defineProvider({
  name: "Lichess",
  hosts: ["lichess.org"],
  auth: {
    oauth: oauth2({
      authorizationUrl: "https://lichess.org/oauth",
      tokenUrl: "https://lichess.org/api/token",
      tokenEndpointAuthMethod: "none",
      scopes: ["preference:read", "email:read", "challenge:read", "study:read", "puzzle:read"],
    }),
    token: secrets({
      label: "Personal access token",
      guide:
        "Create a personal API token at [lichess.org/account/oauth/token](https://lichess.org/account/oauth/token) and paste it below.",
      fields: object({
        token: string({ minLength: 1, title: "Personal API token" }),
      }),
    }),
  },
  async health({ account, fetch, signal }) {
    const token =
      account.method === "oauth" ? account.fields.access_token : account.fields.token;
    const response = await fetch(`${base}/account`, {
      signal,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    const me = await decodeJson(response, object({ id: string(), username: string() }));
    return {
      accountInfo: {
        externalId: me.id,
        username: me.username,
        profileUrl: `https://lichess.org/@/${me.username}`,
      },
    };
  },
});

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/json",
});

const lichessTools = (token: string, signal: AbortSignal) =>
  router({
    getMyAccount: query(
      {
        description: "Get the connected Lichess player's profile, ratings, playtime, and counts.",
        input: object({}),
      },
      async ({ fetch }) =>
        decodeJson(await fetch(`${base}/account`, { signal, headers: authHeaders(token) }), json()),
    ),
    getUser: query(
      {
        description: "Get any Lichess player's public profile and ratings by username.",
        input: object({ username: string() }),
      },
      async ({ fetch }, { username }) =>
        decodeJson(
          await fetch(`${base}/user/${encodeURIComponent(username)}`, {
            signal,
            headers: authHeaders(token),
          }),
          json(),
        ),
    ),
    getUserRatingHistory: query(
      {
        description: "Get full historical rating progression across every variant for a Lichess player.",
        input: object({ username: string() }),
      },
      async ({ fetch }, { username }) =>
        decodeJson(
          await fetch(`${base}/user/${encodeURIComponent(username)}/rating-history`, {
            signal,
            headers: authHeaders(token),
          }),
          json(),
        ),
    ),
    getOngoingGames: query(
      {
        description: "List the connected player's currently ongoing Lichess games.",
        input: object({ count: number().optional() }),
      },
      async ({ fetch }, { count = 10 }) =>
        decodeJson(
          await fetch(`${base}/account/playing?nb=${count}`, {
            signal,
            headers: authHeaders(token),
          }),
          json(),
        ),
    ),
    getDailyPuzzle: query(
      {
        description: "Get today's Lichess daily puzzle.",
        input: object({}),
      },
      async ({ fetch }) =>
        decodeJson(
          await fetch(`${base}/puzzle/daily`, { signal, headers: authHeaders(token) }),
          json(),
        ),
    ),
    getLeaderboard: query(
      {
        description:
          "Get the Lichess top players leaderboard for a perfType (bullet, blitz, rapid, classical, ultraBullet, chess960).",
        input: object({ perfType: string().optional(), count: number().optional() }),
      },
      async ({ fetch }, { perfType = "blitz", count = 20 }) =>
        decodeJson(
          await fetch(`${base}/player/top/${count}/${encodeURIComponent(perfType)}`, {
            signal,
            headers: authHeaders(token),
          }),
          json(),
        ),
    ),
    getCloudEval: query(
      {
        description: "Get Stockfish cloud evaluation for a chess position given as a FEN string.",
        input: object({ fen: string(), multiPv: number().optional() }),
      },
      async ({ fetch }, { fen, multiPv = 1 }) =>
        decodeJson(
          await fetch(
            `${base}/cloud-eval?fen=${encodeURIComponent(fen)}&multiPv=${multiPv}`,
            { signal, headers: authHeaders(token) },
          ),
          json(),
        ),
    ),
    getTvChannels: query(
      {
        description: "Get the currently featured live top games on Lichess TV.",
        input: object({}),
      },
      async ({ fetch }) =>
        decodeJson(
          await fetch(`${base}/tv/channels`, { signal, headers: authHeaders(token) }),
          json(),
        ),
    ),
  });

export default defineApp(
  { user: { accounts: { lichess: lichess.many() } }, icons },
  async ({ user, signal }) => ({
    tools: router(
      await accountRouter(
        user?.accounts.lichess ?? [],
        (account) =>
          lichessTools(
            account.method === "oauth" ? account.fields.access_token : account.fields.token,
            signal,
          ),
        { signal },
      ),
      {
        title: "Lichess",
        description:
          "Lichess API: player profiles, rating history, ongoing games, daily puzzles, leaderboards, and Stockfish cloud evaluations.",
        icons,
      },
    ),
  }),
);

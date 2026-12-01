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

const base = "https://api.igdb.com/v4";
const tokenEndpoint = "https://id.twitch.tv/oauth2/token";

const igdb = defineProvider({
  name: "IGDB",
  hosts: ["api.igdb.com", "id.twitch.tv"],
  auth: {
    twitchApp: secrets({
      label: "Twitch Client ID and secret",
      guide:
        "Register an app in the [Twitch Developer Console](https://dev.twitch.tv/console/apps) and enter its Client ID and Client Secret below. Tama exchanges them automatically for an IGDB token.",
      fields: object({
        clientId: string({ minLength: 1, title: "Twitch Client ID" }),
        clientSecret: string({ minLength: 1, title: "Twitch Client Secret" }),
      }),
    }),
  },
  async health({ account, fetch, signal }) {
    const token = await getToken(account.fields, fetch, signal);
    const response = await fetch(`${base}/genres`, {
      method: "POST",
      signal,
      headers: {
        "Client-ID": account.fields.clientId,
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      body: "fields id,name; limit 1;",
    });
    await decodeJson(response, json());
  },
});

type Fields = { clientId: string; clientSecret: string };

async function getToken(
  fields: Fields,
  fetchFn: typeof fetch,
  signal: AbortSignal,
): Promise<string> {
  const params = new URLSearchParams({
    client_id: fields.clientId,
    client_secret: fields.clientSecret,
    grant_type: "client_credentials",
  });
  const response = await fetchFn(`${tokenEndpoint}?${params.toString()}`, {
    method: "POST",
    signal,
  });
  const data = await decodeJson(response, object({ access_token: string() }));
  return data.access_token;
}

const igdbTools = (fields: Fields, signal: AbortSignal) => {
  const run = async (fetchFn: typeof fetch, endpoint: string, body: string) => {
    const token = await getToken(fields, fetchFn, signal);
    const response = await fetchFn(`${base}/${endpoint}`, {
      method: "POST",
      signal,
      headers: {
        "Client-ID": fields.clientId,
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      body,
    });
    return decodeJson(response, json());
  };

  return router({
    searchGames: query(
      {
        description: "Search IGDB for video games by name, returning ratings, summary, platforms, and release date.",
        input: object({ query: string(), limit: number().optional() }),
      },
      async ({ fetch }, { query: q, limit = 10 }) =>
        run(
          fetch,
          "games",
          `search "${q.replaceAll('"', '\\"')}"; fields id,name,slug,summary,first_release_date,rating,aggregated_rating,genres.name,platforms.name,cover.url; limit ${limit};`,
        ),
    ),
    getGame: query(
      {
        description: "Get full IGDB metadata for a game by numeric IGDB ID.",
        input: object({ id: number() }),
      },
      async ({ fetch }, { id }) =>
        run(
          fetch,
          "games",
          `fields id,name,slug,summary,storyline,first_release_date,rating,rating_count,aggregated_rating,genres.name,platforms.name,involved_companies.company.name,websites.url,cover.url; where id = ${id}; limit 1;`,
        ),
    ),
    getTopRatedGames: query(
      {
        description: "Get highest-rated games on IGDB with at least 50 user ratings.",
        input: object({ limit: number().optional() }),
      },
      async ({ fetch }, { limit = 20 }) =>
        run(
          fetch,
          "games",
          `fields id,name,first_release_date,rating,rating_count,genres.name,platforms.name; where rating_count > 50 & rating != null; sort rating desc; limit ${limit};`,
        ),
    ),
    getPlatforms: query(
      {
        description: "List gaming platforms in IGDB.",
        input: object({ limit: number().optional() }),
      },
      async ({ fetch }, { limit = 50 }) =>
        run(fetch, "platforms", `fields id,name,abbreviation,slug; limit ${limit};`),
    ),
    getGenres: query(
      {
        description: "List game genres in IGDB.",
        input: object({}),
      },
      async ({ fetch }) => run(fetch, "genres", "fields id,name,slug; limit 50;"),
    ),
    queryApicalypse: query(
      {
        description:
          "Run a read-only Apicalypse query against any IGDB v4 endpoint (e.g. games, franchises, companies, release_dates).",
        input: object({ endpoint: string(), body: string() }),
      },
      async ({ fetch }, { endpoint, body }) => run(fetch, endpoint.replace(/^\/+/, ""), body),
    ),
  });
};

export default defineApp(
  { user: { accounts: { igdb: igdb.many() } }, icons },
  async ({ user, signal }) => ({
    tools: router(
      await accountRouter(
        user?.accounts.igdb ?? [],
        (account) => igdbTools(account.fields, signal),
        { signal },
      ),
      {
        title: "IGDB",
        description:
          "IGDB Video Game Database (Twitch): search games, release dates, ratings, platforms, genres, franchises, and custom Apicalypse queries.",
        icons,
      },
    ),
  }),
);

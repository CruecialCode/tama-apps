import {
  accountRouter,
  boolean,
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

const apiBase = "https://api.steampowered.com";
const storeBase = "https://store.steampowered.com/api";

const steam = defineProvider({
  name: "Steam",
  hosts: ["api.steampowered.com", "store.steampowered.com"],
  auth: {
    apiKey: secrets({
      label: "Steam Web API key",
      guide:
        "Register a free Steam Web API key at [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey) and paste it below.",
      fields: object({
        apiKey: string({
          minLength: 1,
          title: "Steam Web API key",
          description: "Your 32-character Steam Web API key.",
        }),
      }),
    }),
  },
  async health({ account, fetch, signal }) {
    const response = await fetch(
      `${apiBase}/ISteamWebAPIUtil/GetSupportedAPIList/v1/?key=${encodeURIComponent(account.fields.apiKey)}`,
      { signal },
    );
    await decodeJson(response, object({ apilist: object({}) }));
  },
});

type Account = { fields: { apiKey: string } };

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) out.set(k, String(v));
  }
  return out.toString();
};

const steamTools = (account: Account, signal: AbortSignal) =>
  router({
    resolveVanityUrl: query(
      {
        description:
          "Resolve a Steam custom vanity URL name (the part after steamcommunity.com/id/) to a 64-bit SteamID.",
        input: object({ vanityUrl: string() }),
      },
      async ({ fetch }, { vanityUrl }) =>
        decodeJson(
          await fetch(
            `${apiBase}/ISteamUser/ResolveVanityURL/v1/?${qs({ key: account.fields.apiKey, vanityurl: vanityUrl })}`,
            { signal },
          ),
          json(),
        ),
    ),
    getPlayerSummaries: query(
      {
        description:
          "Get Steam player profile summaries (display name, avatar, online status, current game) for one or more comma-separated 64-bit SteamIDs.",
        input: object({ steamIds: string() }),
      },
      async ({ fetch }, { steamIds }) =>
        decodeJson(
          await fetch(
            `${apiBase}/ISteamUser/GetPlayerSummaries/v2/?${qs({ key: account.fields.apiKey, steamids: steamIds })}`,
            { signal },
          ),
          json(),
        ),
    ),
    getOwnedGames: query(
      {
        description:
          "List games owned by a Steam user along with total and 2-week playtime in minutes.",
        input: object({
          steamId: string(),
          includeAppInfo: boolean().optional(),
          includePlayedFreeGames: boolean().optional(),
        }),
      },
      async ({ fetch }, { steamId, includeAppInfo = true, includePlayedFreeGames = true }) =>
        decodeJson(
          await fetch(
            `${apiBase}/IPlayerService/GetOwnedGames/v1/?${qs({
              key: account.fields.apiKey,
              steamid: steamId,
              include_appinfo: includeAppInfo,
              include_played_free_games: includePlayedFreeGames,
            })}`,
            { signal },
          ),
          json(),
        ),
    ),
    getRecentlyPlayedGames: query(
      {
        description: "List games a Steam user has played in the last two weeks.",
        input: object({ steamId: string(), count: number().optional() }),
      },
      async ({ fetch }, { steamId, count }) =>
        decodeJson(
          await fetch(
            `${apiBase}/IPlayerService/GetRecentlyPlayedGames/v1/?${qs({
              key: account.fields.apiKey,
              steamid: steamId,
              count,
            })}`,
            { signal },
          ),
          json(),
        ),
    ),
    getFriendList: query(
      {
        description: "Get the public friends list for a Steam user.",
        input: object({ steamId: string() }),
      },
      async ({ fetch }, { steamId }) =>
        decodeJson(
          await fetch(
            `${apiBase}/ISteamUser/GetFriendList/v1/?${qs({
              key: account.fields.apiKey,
              steamid: steamId,
              relationship: "friend",
            })}`,
            { signal },
          ),
          json(),
        ),
    ),
    getPlayerAchievements: query(
      {
        description: "Get a player's achievements and unlock timestamps for a specific Steam app ID.",
        input: object({ steamId: string(), appId: number(), language: string().optional() }),
      },
      async ({ fetch }, { steamId, appId, language = "english" }) =>
        decodeJson(
          await fetch(
            `${apiBase}/ISteamUserStats/GetPlayerAchievements/v1/?${qs({
              key: account.fields.apiKey,
              steamid: steamId,
              appid: appId,
              l: language,
            })}`,
            { signal },
          ),
          json(),
        ),
    ),
    getUserStatsForGame: query(
      {
        description: "Get per-game statistics for a Steam player and app ID.",
        input: object({ steamId: string(), appId: number() }),
      },
      async ({ fetch }, { steamId, appId }) =>
        decodeJson(
          await fetch(
            `${apiBase}/ISteamUserStats/GetUserStatsForGame/v2/?${qs({
              key: account.fields.apiKey,
              steamid: steamId,
              appid: appId,
            })}`,
            { signal },
          ),
          json(),
        ),
    ),
    getGameNews: query(
      {
        description: "Fetch recent patch notes and news articles for a Steam app ID.",
        input: object({ appId: number(), count: number().optional(), maxLength: number().optional() }),
      },
      async ({ fetch }, { appId, count = 10, maxLength = 500 }) =>
        decodeJson(
          await fetch(
            `${apiBase}/ISteamNews/GetNewsForApp/v2/?${qs({
              appid: appId,
              count,
              maxlength: maxLength,
            })}`,
            { signal },
          ),
          json(),
        ),
    ),
    searchStore: query(
      {
        description: "Search the Steam Store catalog by title.",
        input: object({ term: string(), countryCode: string().optional(), language: string().optional() }),
      },
      async ({ fetch }, { term, countryCode = "US", language = "english" }) =>
        decodeJson(
          await fetch(
            `${storeBase}/storesearch/?${qs({ term, cc: countryCode, l: language })}`,
            { signal },
          ),
          json(),
        ),
    ),
    getAppDetails: query(
      {
        description: "Get Steam Store details, pricing, genres, screenshots, and release date for an app ID.",
        input: object({ appId: number(), countryCode: string().optional() }),
      },
      async ({ fetch }, { appId, countryCode = "US" }) =>
        decodeJson(
          await fetch(
            `${storeBase}/appdetails?${qs({ appids: appId, cc: countryCode })}`,
            { signal },
          ),
          json(),
        ),
    ),
  });

export default defineApp(
  { user: { accounts: { steam: steam.many() } }, icons },
  async ({ user, signal }) => ({
    tools: router(
      await accountRouter(user?.accounts.steam ?? [], (account) => steamTools(account, signal), {
        signal,
      }),
      {
        title: "Steam",
        description:
          "Steam Web API and Store: owned games, playtime, recently played titles, achievements, player profiles, friends, and game news.",
        icons,
      },
    ),
  }),
);

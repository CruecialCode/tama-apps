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

const riot = defineProvider({
  name: "Riot Games",
  hosts: [
    "americas.api.riotgames.com",
    "europe.api.riotgames.com",
    "asia.api.riotgames.com",
    "sea.api.riotgames.com",
    "na1.api.riotgames.com",
    "euw1.api.riotgames.com",
    "eun1.api.riotgames.com",
    "kr.api.riotgames.com",
    "br1.api.riotgames.com",
    "jp1.api.riotgames.com",
    "oc1.api.riotgames.com",
  ],
  auth: {
    apiKey: secrets({
      label: "Riot API key",
      guide:
        "Generate a Riot Games API key at [developer.riotgames.com](https://developer.riotgames.com) and paste it below.",
      fields: object({
        apiKey: string({
          minLength: 1,
          title: "Riot API key",
          description: "Your RGAPI-... key from developer.riotgames.com.",
        }),
      }),
    }),
  },
  async health({ account, fetch, signal }) {
    const response = await fetch("https://na1.api.riotgames.com/lol/status/v4/platform-data", {
      signal,
      headers: { "X-Riot-Token": account.fields.apiKey },
    });
    await decodeJson(response, object({ id: string() }));
  },
});

type Account = { fields: { apiKey: string } };
const hdrs = (account: Account) => ({ "X-Riot-Token": account.fields.apiKey });

const riotTools = (account: Account, signal: AbortSignal) =>
  router({
    getAccountByRiotId: query(
      {
        description:
          "Look up a Riot account (PUUID) by Riot ID (gameName and tagLine). regionalRoute is americas, europe, or asia (default americas).",
        input: object({
          gameName: string(),
          tagLine: string(),
          regionalRoute: string().optional(),
        }),
      },
      async ({ fetch }, { gameName, tagLine, regionalRoute = "americas" }) =>
        decodeJson(
          await fetch(
            `https://${regionalRoute}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getLeagueSummoner: query(
      {
        description:
          "Get League of Legends summoner profile by PUUID. platform is na1, euw1, eun1, kr, br1, jp1, or oc1 (default na1).",
        input: object({ puuid: string(), platform: string().optional() }),
      },
      async ({ fetch }, { puuid, platform = "na1" }) =>
        decodeJson(
          await fetch(
            `https://${platform}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${encodeURIComponent(puuid)}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getLeagueRankedEntries: query(
      {
        description:
          "Get League of Legends ranked Solo/Duo and Flex tier, division, LP, wins, and losses by PUUID.",
        input: object({ puuid: string(), platform: string().optional() }),
      },
      async ({ fetch }, { puuid, platform = "na1" }) =>
        decodeJson(
          await fetch(
            `https://${platform}.api.riotgames.com/lol/league/v4/entries/by-puuid/${encodeURIComponent(puuid)}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getLeagueMatchIds: query(
      {
        description:
          "List recent League of Legends match IDs for a player PUUID. regionalRoute is americas, europe, asia, or sea.",
        input: object({
          puuid: string(),
          regionalRoute: string().optional(),
          count: number().optional(),
          start: number().optional(),
        }),
      },
      async ({ fetch }, { puuid, regionalRoute = "americas", count = 20, start = 0 }) =>
        decodeJson(
          await fetch(
            `https://${regionalRoute}.api.riotgames.com/lol/match/v5/matches/by-puuid/${encodeURIComponent(puuid)}/ids?start=${start}&count=${count}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getLeagueMatch: query(
      {
        description: "Get full details, KDA, items, and stats for a League of Legends match ID.",
        input: object({ matchId: string(), regionalRoute: string().optional() }),
      },
      async ({ fetch }, { matchId, regionalRoute = "americas" }) =>
        decodeJson(
          await fetch(
            `https://${regionalRoute}.api.riotgames.com/lol/match/v5/matches/${encodeURIComponent(matchId)}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getLeagueChampionMastery: query(
      {
        description: "Get top League of Legends champion masteries for a PUUID.",
        input: object({
          puuid: string(),
          platform: string().optional(),
          count: number().optional(),
        }),
      },
      async ({ fetch }, { puuid, platform = "na1", count = 10 }) =>
        decodeJson(
          await fetch(
            `https://${platform}.api.riotgames.com/lol/champion-mastery/v4/champion-masteries/by-puuid/${encodeURIComponent(puuid)}/top?count=${count}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getTftRankedEntries: query(
      {
        description: "Get Teamfight Tactics ranked tier, LP, wins, and losses by PUUID.",
        input: object({ puuid: string(), platform: string().optional() }),
      },
      async ({ fetch }, { puuid, platform = "na1" }) =>
        decodeJson(
          await fetch(
            `https://${platform}.api.riotgames.com/tft/league/v1/by-puuid/${encodeURIComponent(puuid)}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getTftMatchIds: query(
      {
        description: "List recent Teamfight Tactics match IDs for a player PUUID.",
        input: object({
          puuid: string(),
          regionalRoute: string().optional(),
          count: number().optional(),
        }),
      },
      async ({ fetch }, { puuid, regionalRoute = "americas", count = 20 }) =>
        decodeJson(
          await fetch(
            `https://${regionalRoute}.api.riotgames.com/tft/match/v1/matches/by-puuid/${encodeURIComponent(puuid)}/ids?count=${count}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getTftMatch: query(
      {
        description: "Get placements, traits, and units for a Teamfight Tactics match ID.",
        input: object({ matchId: string(), regionalRoute: string().optional() }),
      },
      async ({ fetch }, { matchId, regionalRoute = "americas" }) =>
        decodeJson(
          await fetch(
            `https://${regionalRoute}.api.riotgames.com/tft/match/v1/matches/${encodeURIComponent(matchId)}`,
            { signal, headers: hdrs(account) },
          ),
          json(),
        ),
    ),
    getPlatformStatus: query(
      {
        description: "Check live League of Legends server status and active incidents.",
        input: object({ platform: string().optional() }),
      },
      async ({ fetch }, { platform = "na1" }) =>
        decodeJson(
          await fetch(`https://${platform}.api.riotgames.com/lol/status/v4/platform-data`, {
            signal,
            headers: hdrs(account),
          }),
          json(),
        ),
    ),
  });

export default defineApp(
  { user: { accounts: { riot: riot.many() } }, icons },
  async ({ user, signal }) => ({
    tools: router(
      await accountRouter(user?.accounts.riot ?? [], (account) => riotTools(account, signal), {
        signal,
      }),
      {
        title: "Riot Games",
        description:
          "Riot Games API for League of Legends and Teamfight Tactics: Riot IDs, ranked tiers, match history, champion mastery, and platform status.",
        icons,
      },
    ),
  }),
);

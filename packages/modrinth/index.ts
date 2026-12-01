import { decodeJson, defineApp, json, number, object, query, router, string } from "apps";
import { icons } from "./icon.js";

const base = "https://api.modrinth.com/v2";
const headers = { Accept: "application/json", "User-Agent": "Tama/1.0 (https://tama.metafy.gg)" };

export default defineApp({ user: { accounts: {} }, icons }, async ({ signal }) => ({
  tools: router(
    {
      searchProjects: query(
        {
          description:
            "Search Modrinth for Minecraft mods, modpacks, resource packs, shaders, or plugins. index can be relevance, downloads, follows, newest, or updated.",
          input: object({
            query: string(),
            index: string().optional(),
            limit: number().optional(),
            offset: number().optional(),
            facets: string().optional(),
          }),
        },
        async ({ fetch }, { query: q, index = "relevance", limit = 15, offset = 0, facets }) => {
          const params = new URLSearchParams({
            query: q,
            index,
            limit: String(limit),
            offset: String(offset),
          });
          if (facets) params.set("facets", facets);
          return decodeJson(
            await fetch(`${base}/search?${params.toString()}`, { signal, headers }),
            json(),
          );
        },
      ),
      getProject: query(
        {
          description: "Get full metadata, downloads, loaders, and versions list for a Modrinth project slug or ID.",
          input: object({ idOrSlug: string() }),
        },
        async ({ fetch }, { idOrSlug }) =>
          decodeJson(
            await fetch(`${base}/project/${encodeURIComponent(idOrSlug)}`, { signal, headers }),
            json(),
          ),
      ),
      getProjectVersions: query(
        {
          description:
            "List downloadable release files and changelogs for a Modrinth project, optionally filtered by loader (fabric, forge, neoforge, quilt) or gameVersion.",
          input: object({
            idOrSlug: string(),
            loader: string().optional(),
            gameVersion: string().optional(),
          }),
        },
        async ({ fetch }, { idOrSlug, loader, gameVersion }) => {
          const params = new URLSearchParams();
          if (loader) params.set("loaders", JSON.stringify([loader]));
          if (gameVersion) params.set("game_versions", JSON.stringify([gameVersion]));
          const qs = params.toString();
          return decodeJson(
            await fetch(
              `${base}/project/${encodeURIComponent(idOrSlug)}/version${qs ? `?${qs}` : ""}`,
              { signal, headers },
            ),
            json(),
          );
        },
      ),
      getProjectDependencies: query(
        {
          description: "List required and optional project dependencies for a Modrinth project.",
          input: object({ idOrSlug: string() }),
        },
        async ({ fetch }, { idOrSlug }) =>
          decodeJson(
            await fetch(`${base}/project/${encodeURIComponent(idOrSlug)}/dependencies`, {
              signal,
              headers,
            }),
            json(),
          ),
      ),
      getUser: query(
        {
          description: "Get a Modrinth creator's profile by username or user ID.",
          input: object({ idOrUsername: string() }),
        },
        async ({ fetch }, { idOrUsername }) =>
          decodeJson(
            await fetch(`${base}/user/${encodeURIComponent(idOrUsername)}`, { signal, headers }),
            json(),
          ),
      ),
      getUserProjects: query(
        {
          description: "List all projects published by a Modrinth user.",
          input: object({ idOrUsername: string() }),
        },
        async ({ fetch }, { idOrUsername }) =>
          decodeJson(
            await fetch(`${base}/user/${encodeURIComponent(idOrUsername)}/projects`, {
              signal,
              headers,
            }),
            json(),
          ),
      ),
      getLoaders: query(
        {
          description: "List supported Modrinth mod loaders (Fabric, Forge, NeoForge, Paper, etc.).",
          input: object({}),
        },
        async ({ fetch }) => decodeJson(await fetch(`${base}/tag/loader`, { signal, headers }), json()),
      ),
      getGameVersions: query(
        {
          description: "List supported Minecraft game versions on Modrinth.",
          input: object({}),
        },
        async ({ fetch }) =>
          decodeJson(await fetch(`${base}/tag/game_version`, { signal, headers }), json()),
      ),
    },
    {
      title: "Modrinth",
      description:
        "Modrinth API v2: search Minecraft mods, modpacks, plugins, and shaders, inspect versions and dependencies, and browse creators.",
      icons,
    },
  ),
}));

# Tama apps

Tama's app catalog: ready-made apps that connect Tama to third-party services. Each directory
under `packages/` is one app, published as `@tama/<service>`, with its tools, sign-in methods and
icon.

## Using these apps

You don't need this repo to use them. In Tama, open **Add app**, pick a service and sign in.
Tama's Add app page reads its catalog from this repo's feed (see [Catalog feed](#catalog-feed)).
Each app's `README.md` says what it covers, how to get its API key or set up OAuth, and its known
gaps.

To run your own copy of an app, or a modified one, deploy its directory to your Tama server with
the command-line tool from the Tama server's repository, `executor` (`bun run executor` in a
checkout of that repository runs it):

```sh
executor apps create --name "Resend" --files packages/resend
```

`scripts/deploy.sh <id>...` does the same for several packages and updates apps that already
exist (`EXECUTOR_HOST` selects the Tama server; `.local/env` can set it).

## Layout

- `packages/<id>/`: one app. `index.ts` defines it with the `apps` SDK, `package.json` names it,
  `icon.ts` holds its icons and `README.md` documents it. OpenAPI apps add `openapi.ts`.
- `catalog/apps.json`: the apps the catalog lists, in display order, with their categories.
- `shared/google-tools/`: tool sources copied into the Google packages by
  `scripts/google-vendor.ts`.
- `scripts/`: authoring and publishing tools.

## Contributing an app

[AUTHORING.md](AUTHORING.md) is this repo's contract for a package: choosing the interface, auth,
required files, icons and verification. For the `apps` SDK itself (tools, accounts, approvals and
the OpenAPI, GraphQL and MCP helpers), the guide is a Tama server's `app-authoring` skill: an agent
connected to the server reads it with the MCP `skills` tool (app `tama`, skill `app-authoring`).
Then:

```sh
bun install
scripts/check.sh <id>    # typecheck, compile the OpenAPI document, deploy to a local Tama server
```

## Catalog feed

`bun scripts/feed.ts --out feed` builds the feed Tama's Add app page reads (`index.json`,
`apps/<id>.json`, `icons/<hash>.<ext>`). On every push to `main`, `.github/workflows/pages.yml`
builds it and deploys the `feed` directory to this repository's GitHub Pages site, replacing the
previous deployment. Pages must be set to deploy from GitHub Actions in the repository's settings.
A Tama server lists these apps when its `EXECUTOR_CATALOG_URL` setting is that site's
`index.json`.

## Microsoft Graph slices

`packages/microsoft-teams/openapi.json` and `packages/excel/graph-excel.json` are generated from
Microsoft's Graph v1.0 OpenAPI document by `scripts/graph-slice.ts` (path filter, pruned
components, bounded schema depth so the hosted tool listing stays small). The script's header
has the regeneration commands; each file records its source commit in `info.x-tama-slice`.

## License

[MIT](LICENSE)

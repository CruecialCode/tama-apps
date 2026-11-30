# Adobe Marketing Agent

Authorized Adobe marketing context, preferences and agent capabilities from
Adobe's hosted Marketing Agent (Adobe Experience Platform) service.

Interface: Adobe's official remote MCP server, `https://aep-ai-ama.adobe.io/mcp`
(listed on https://developer.adobe.com). Tools are whatever the server lists for
the account; the list needs credentials, so the tool count
is unknown here.

Auth:

- OAuth (`oauth`): the server publishes OAuth metadata (authorization code with
  PKCE S256, refresh tokens) and a dynamic client registration endpoint at
  `https://aep-ai-ama.adobe.io/register`. The account must have access to
  Adobe's Marketing Agent.

**Connect limitation.** Adobe's registration endpoint accepts only an allowlist
of redirect URIs. Registration with `http://127.0.0.1:4399/api/oauth/callback`
(a local server's callback) succeeds, but the `https://` callbacks tried
return `400 invalid_redirect_uri`. A hosted Tama server registers
`/api/oauth/callback` on its own address (for example
`https://<your-tama-server>/api/oauth/callback`), so its registration is
expected to be refused unless Adobe allowlists that URI, and connecting on a
hosted Tama server is not verified and is likely to fail. Adobe's community
reports the same behaviour for its Analytics/CJA MCP servers; their workaround
is an OAuth credential created in the Adobe Developer Console with the custom
redirect URI (the one the connect page shows: `/api/oauth/callback` on the Tama
server's address, unless its operator set `EXECUTOR_OAUTH_CALLBACK_URL`), which
Tama's connect page can take as a user-supplied client. No full OAuth
connect (sign-in and token exchange) was tested, only the metadata, the
unauthenticated probe and loopback registration.

Approvals: every tool the server does not mark read-only asks for approval.

Known gaps: no API-key method exists. Account health only verifies the token
reaches the MCP server. Icon exception: the icon is Adobe's corporate mark.
Simple Icons has no Adobe entry and Adobe publishes no separate mark for this
service; the corporate mark is used knowingly as the only available logo.

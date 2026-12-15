# Connect an Aiven account

Use this when the user has an Aiven account but neither the Aiven MCP server nor the `avn` CLI is connected to it. The user has to sign in themselves. Give them the steps, keep working on anything that doesn't need Aiven, and check the connection when they're back.

There are two ways to connect. Use the MCP server if the host supports it, and the `avn` CLI if it doesn't or the user prefers it. Either one is enough.

## With the Aiven MCP server

Signing in happens in the user's browser. Full setup steps for every client, including installing the MCP server without the plugin, are in the Aiven docs: https://aiven.io/docs/tools/mcp-server.md

### If the Aiven plugin is installed

| Host | How the user signs in |
| --- | --- |
| Claude Code | Run `/mcp`, select the Aiven server, and complete the sign-in in the browser. |
| Cursor | Open **Settings → Tools & MCP**, find the Aiven server, and click **Connect**. |
| ChatGPT and Codex | Sign in when prompted on install. Otherwise open the Aiven plugin in the Plugins Directory and connect it. |
| Antigravity | Complete the browser sign-in that Antigravity opens for the plugin. If it didn't open, find the Aiven plugin under **Customizations** and sign in from there. |

### If the Aiven plugin isn't installed

If the host has no Aiven plugin or MCP server, the user can add the server. For example, in Claude Code:

```bash
claude mcp add --transport http aiven https://mcp.aiven.live/mcp
```

For other hosts, point the user to the setup steps at https://aiven.io/docs/tools/mcp-server.md. The server URL is always `https://mcp.aiven.live/mcp`.

## With the `avn` CLI

1. If `avn` isn't installed, ask the user to install it by following the Aiven CLI docs: https://aiven.io/docs/tools/cli.md
2. Ask the user to run `avn user login <their email>` in their own terminal and enter their password when prompted. To use a token instead, they create one in the Console (https://aiven.io/docs/platform/howto/create_authentication_token.md) and run `avn user login <their email> --token`.
3. Never ask the user to paste a password or token into the chat, and don't run the login yourself with their secrets.

If the user has more than one project, set the one to use with `avn project switch <project>`, or pass `--project <project>` to each command. CLI reference: https://aiven.io/docs/tools/cli.md

## Check the connection

When the user says they've signed in, check it yourself rather than asking whether it worked: call `aiven_project_list` on the MCP server, or run `avn user info` and `avn project list`. If it succeeds, go back to the task that needed Aiven.

## If sign-in fails

- **"MCP connections are not allowed" or a similar authorization error:** an organization admin must turn on **Admin → Authentication → Allow MCP connections** in the Aiven Console. If the user created the account, they are the admin. See https://aiven.io/docs/tools/mcp-server.md
- **The browser sign-in doesn't open or keeps failing:** ask the user to sign in to https://console.aiven.io first, then try again.
- **The user signed in to the wrong account or organization:** ask them to sign out in the browser and sign in with the right one.

Don't create a claimable project because an existing account's sign-in failed. Ask the user to sign in again instead.

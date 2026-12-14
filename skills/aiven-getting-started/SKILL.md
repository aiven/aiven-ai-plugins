---
name: aiven-getting-started
description: >-
  Get an agent from zero to a working Aiven service, with or without an Aiven
  account, without stopping to wait for a human. Use when the user asks for a
  database or data service: PostgreSQL ("I need a Postgres for this app",
  "give me a DATABASE_URL"), Apache Kafka, Valkey or a cache, OpenSearch,
  ClickHouse or MySQL, wants one in a specific cloud or region or kept in the
  EU, mentions Aiven ("use Aiven", "connect my Aiven account"), or when an
  Aiven MCP tool call fails or the Aiven tools are missing. Decides between
  using the Aiven MCP server or avn CLI, helping the user sign in or sign up,
  and creating a claimable PostgreSQL project with no signup. Once a service
  exists, the aiven-postgresql skill, if installed, handles Postgres schemas,
  migrations and queries.
metadata:
  version: "2.0.0"
---

# Get started with Aiven

Get the user the Aiven service their task needs, then go back to the task. Pick one of three paths, keep going without waiting on the human unless only they can decide, and always tell them what you created.

## Before you start

- **Keep what already works.** If the project already has a working `DATABASE_URL`, auth provider or database the user wants to keep, use it. Don't replace it unless the user asks.
- **Keep secrets out of git and out of the chat.** Write connection strings, passwords, tokens and certificates to `.env` or another file listed in `.gitignore`. Don't print them in your replies.

## Choose a path

Check these in order and take the first one that applies.

### 1. You can already reach the user's account: use it

Check what's available, in this order:

- **The Aiven MCP server.** If its tools are available (for example `aiven_project_list`), call `aiven_project_list`. The server's name differs between hosts, so look for the tool names, not a server name.
- **The `avn` CLI.** If `avn` is installed, run `avn user info`. If it succeeds, the CLI is logged in.

If either works, the user has a connected account. Use it for their task, with their existing projects and services. Both can create every Aiven service type and list its plans, including free plans where they exist. Never create a claimable project for a user whose account works.

### 2. The user has an account, but it isn't connected: help them sign in

Signs of an existing account:

- The Aiven MCP tools exist but fail with an authentication error, or `avn` is installed but not logged in.
- The project already uses an Aiven service (for example a `*.aivencloud.com` host in its config).
- The user says they have an Aiven account.

Follow [references/authenticate.md](references/authenticate.md) to connect it, through the MCP server or the `avn` CLI. While the user signs in, carry on with any work that doesn't need Aiven.

If their credentials fail, ask them to sign in again. Don't create a claimable project instead: it would sit outside their account and their organization's settings.

If you can't tell whether the user has an account and they are there to answer, ask once: "Do you already have an Aiven account? If not, I can create a temporary database now that you can claim later."

### 3. No account, or nobody to sign in

What you can do without an account depends on what the task needs.

**The task needs PostgreSQL: create a claimable project.** Take this path when the user has no Aiven account, doesn't want to sign up yet, or isn't there to finish a browser sign-in (for example an unattended or scheduled run). It needs nothing installed: no plugin, no MCP server and no account, only an HTTP client such as `curl`. Follow [references/claimable-project.md](references/claimable-project.md). In short:

1. Get the email of the person who will claim the project. Ask once. If nobody can answer, use `git config user.email`, and tell the human which address you used.
2. Create the project with one PostgreSQL service.
3. Write the connection details to `.env` straight away. The password is returned only once.
4. Get a claim link and show it to the human right away, with the times the database will be powered off (about an hour after creation) and the project deleted.
5. Do the work that needs the database first, with the aiven-postgresql skill if it's installed. After power-off, the human has to claim the project and power the service on before you can use it again. Before any production deploy, make claiming the next step.

**The task needs another service (Kafka, Valkey, OpenSearch, ClickHouse, MySQL or an app): the user needs an account.** Claimable projects only create PostgreSQL.

- If the human is there, send them to https://console.aiven.io/signup (no credit card needed), then follow [references/authenticate.md](references/authenticate.md) to connect. Say which service you'll create once they're connected, and keep working on anything that doesn't need it.
- If the task needs PostgreSQL as well, create the claimable PostgreSQL project now rather than waiting. When the human claims it into their new account, you can add the other services to the same project.
- If nobody can sign up (an unattended run), do everything that doesn't need the service, then tell the human what's left and that it needs an Aiven account. Don't swap in a different product or a local substitute without asking.

## Tell the human what you did

As soon as a service exists, tell the human:

- what you created: the service type, and its project and service names
- where the connection details are (for example `DATABASE_URL` in `.env`) and that they are not committed
- for a claimable project: that it's temporary, the time the database will be powered off (about an hour after creation, with no data lost), the exact time it will be deleted unless claimed, the claim link and that it expires within 30 minutes (ask the agent for a new one), and which email address must be used to claim it
- for a claimable project: that it runs in the EU, and that after claiming they can choose their own cloud and region

## When things go wrong

- **An MCP or CLI call fails for a signed-in user:** report the error and retry once. Don't switch to a claimable project.
- **Creating a claimable project fails:** read the error and follow "When a call fails" in [references/claimable-project.md](references/claimable-project.md). Only when the feature is unavailable, send the human to https://console.aiven.io/signup and tell them what you'll do once they've signed up.
- **For anything else about Aiven,** read the docs at https://aiven.io/docs/llms.txt. Every docs page is also available as Markdown by adding `.md` to its URL.

# AGENTS.md

Guidance for AI coding agents and people working in this repository.

## What this repository is

The Aiven plugin for AI coding agents. It bundles the Aiven MCP server (`https://mcp.aiven.live/mcp`) with agent skills that teach the agent how to use Aiven well. The repository root is the plugin for every supported host:

| Host | Manifest | MCP configuration |
| --- | --- | --- |
| Claude Code | `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | `.mcp.json` |
| Cursor | `.cursor-plugin/plugin.json`, `.cursor-plugin/marketplace.json` | `.mcp.json` |
| ChatGPT and Codex | `plugin.json` (settings under `extensions.com.openai`), `.agents/plugins/marketplace.json` | `mcp.json` |
| Antigravity | `.antigravity-plugin/plugin.json` | `mcp_config.json` |
| Any [Agent Plugins](https://agent-plugins.org/specification) host | `plugin.json` | `mcp.json` |

Skills live in `skills/<skill-name>/SKILL.md` and follow the [Agent Skills specification](https://agentskills.io/specification). Every host reads the same `skills/` folder, so there are no per-host copies.

Rules for the manifests:

- The root `plugin.json` schema is closed. Only `$schema`, `name`, `version`, `description`, `author`, `homepage`, `repository`, `license`, `keywords` and `extensions` are allowed. Host-specific settings go in that host's own manifest, or under a reverse-domain key in `extensions`.
- ChatGPT and Codex read their listing details (display name, descriptions, starter prompts, logo) from `extensions.com.openai.interface` in the root `plugin.json`. Don't add a `.codex-plugin/plugin.json`: OpenAI ignores it when the root manifest has that section, and the checks fail if it exists.
- The three MCP files point at the same server but use each host's spelling: `.mcp.json` has `"type": "http"` and `url` (Claude Code, Cursor), `mcp.json` has `"type": "streamable-http"` and `url` (Agent Plugins, ChatGPT, Codex), and `mcp_config.json` has `serverUrl` (Antigravity).
- Every manifest uses the plugin name `aiven` and the same version as the root `plugin.json`.

## Writing skills

- **Names:** `aiven-` followed by the product or task, in lowercase with hyphens, for example `aiven-postgresql`. The folder name and the `name` field must match.
- **Descriptions decide whether a skill is used.** Say what the skill does and list the requests it should handle, in the words a user would use. Name the sibling skill that should handle a request instead when two skills overlap. Keep it under 1,024 characters.
- **Keep skills thin.** `SKILL.md` holds decisions and guardrails. Put detail in `references/*.md`, and link to the Aiven docs (every docs page is also served as Markdown with a `.md` suffix) rather than copying them. The `SKILL.md` body must stay under 24,000 bytes, the most Antigravity reads.
- **Don't hardcode the MCP server name.** Hosts name it differently (`plugin:aiven:aiven` in Claude Code, `aiven_aiven` in Antigravity). Refer to "the Aiven MCP server" and its tool names, such as `aiven_project_list`.
- **Work unattended.** Don't make a step wait for a reply unless the decision is the user's to make, and never stop at a signup link.
- **Describe the no-signup flow as a claimable project,** the name the API uses.
- **Keep the user's setup.** Don't replace an existing database, auth provider or Aiven account unless the user asks.
- **Keep secrets out of git.** Connection strings, passwords, CA certificates and tokens go in `.env` or files listed in `.gitignore`.
- **List every command the skill runs** in `allowed-tools`, if the skill declares it.

## Checks

The development tooling lives in `tools/`, outside the files the plugin loads. Keep `package.json` and lockfiles out of the repository root: Claude Code installs the packages in a lockfile at the plugin root when someone installs the plugin, and the Claude plugin directory holds such a version for review.

In `tools/`, run `npm ci` once, then `npm run validate` before opening a pull request. CI runs the same script. It checks:

- every manifest parses, uses the name `aiven` and carries the version in the root `plugin.json`, and there's no `package.json` or lockfile at the repository root
- the manifests that have a published JSON Schema match it
- file paths in the manifests exist
- every MCP configuration points at the same server URL
- each skill passes [`skills-ref`](https://www.npmjs.com/package/skills-ref) validation, its name starts with `aiven-` and matches its folder, its description is under 1,024 characters, its body is under 24,000 bytes and its `allowed-tools` is well formed
- relative links in the skills and `README.md` resolve

## Releases

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`). On every push to `main`, release-please opens or updates a release pull request that bumps the version in every manifest and adds the changes to `CHANGELOG.md`. Merging that pull request tags the release. Don't edit version numbers by hand.

Each release also gets one `<skill>.tar.gz` per skill and an `index.json` attached as assets, built by `tools/scripts/build-release.mjs`. The index follows the [Agent Skills discovery spec](https://github.com/cloudflare/agent-skills-discovery-rfc) (v0.2.0), with each skill's URL pointing at that release's archive and a SHA-256 digest of it. aiven.io serves the latest release's `index.json` at `/.well-known/agent-skills/index.json`. The archives are reproducible: the same files always give the same digest. The release workflow then moves the `stable` tag to the new release; the Claude plugin directory tracks `stable`, so only released versions reach the listing. In `tools/`, run `npm run build:release -- v0.0.0` to try it locally; it needs GNU tar, so on macOS run `brew install gnu-tar` first (the script uses `gtar` when it's installed).

ChatGPT and Codex don't read the repository: their listing is updated by uploading a ZIP in the [OpenAI plugin dashboard](https://platform.openai.com/plugins) with **Create draft from ZIP**. After a release, run `npm run build:chatgpt-zip` in `tools/` and upload `dist/chatgpt/aiven-<version>.zip`. The script packs `plugin.json`, `mcp.json`, `skills/` and the logo, renames the package to the name the dashboard gave the listing, and adds the MCP server's OAuth settings, which the dashboard requires and the Agent Plugins 1.0.0 schema doesn't allow in the repository's `mcp.json`.

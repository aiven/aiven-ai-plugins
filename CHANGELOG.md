# Changelog

All notable changes to the Aiven plugin and its skills are recorded here. From 1.0.7 onwards, [release-please](https://github.com/googleapis/release-please) writes this file from the commit messages on `main`.

## [1.2.1](https://github.com/aiven/aiven-ai-plugins/compare/v1.2.0...v1.2.1) (2026-12-16)


### Bug Fixes

* remove the unused README screenshots ([369478e](https://github.com/aiven/aiven-ai-plugins/commit/369478e52c677ce64a8ac3c157f0b9be43cb1108))
* remove the unused README screenshots ([faa7f5e](https://github.com/aiven/aiven-ai-plugins/commit/faa7f5e0b2f3d10b89f305492a2600d492a0dcfd))

## [1.2.0](https://github.com/aiven/aiven-ai-plugins/compare/v1.1.0...v1.2.0) (2026-12-15)


### Features

* build the ZIP for the OpenAI plugin dashboard ([#12](https://github.com/aiven/aiven-ai-plugins/pull/12)) ([568b940](https://github.com/aiven/aiven-ai-plugins/commit/568b940dee6195ac1490fc5a150d14cb3f48c7e8))


### Bug Fixes

* describe what the MCP tools can do and complete the directory listing details ([#11](https://github.com/aiven/aiven-ai-plugins/pull/11)) ([f613816](https://github.com/aiven/aiven-ai-plugins/commit/f613816f6693df7bfea8eb0c5c1e41f9e7a38d1f))

## [1.1.0](https://github.com/aiven/aiven-ai-plugins/compare/v1.0.6...v1.1.0) (2026-12-15)


### Features

* add ChatGPT and Codex support, the Agent Plugins manifests, release automation and validation CI, including Claude's and Antigravity's own plugin validators ([#7](https://github.com/aiven/aiven-ai-plugins/pull/7))
* attach skill archives and a discovery index to each release ([fecca20](https://github.com/aiven/aiven-ai-plugins/commit/fecca20f3b1220349886ed33cea4cc074bf7eeaf))
* rewrite aiven-getting-started as the entry point for any Aiven service, with a no-signup path that creates a claimable PostgreSQL project ([#8](https://github.com/aiven/aiven-ai-plugins/pull/8))
* add the aiven-postgresql skill: create, connect, migrations, queries, extensions and pgvector, power on and plan changes ([#8](https://github.com/aiven/aiven-ai-plugins/pull/8))
* add Cursor install steps to the README ([6b53ea3](https://github.com/aiven/aiven-ai-plugins/commit/6b53ea3a3c26973a0db37850f9179957307beda9))


### Bug Fixes

* add license and remove logo param ([#4](https://github.com/aiven/aiven-ai-plugins/issues/4)) ([914b798](https://github.com/aiven/aiven-ai-plugins/commit/914b79822770399614441ddd6e472bd7c206bd2e))
* check service state without printing secrets and keep the skill description to Aiven ([960b1d5](https://github.com/aiven/aiven-ai-plugins/commit/960b1d5768502b4c56f21caef00ac4c65856f97f))
* make cursor plugin.json pass template validation ([634f41d](https://github.com/aiven/aiven-ai-plugins/commit/634f41d6852957cb9280e9245f2ea6f74645b4f1), [ae919a3](https://github.com/aiven/aiven-ai-plugins/commit/ae919a314baaf7421cf7e92d79bc28e175128b29))
* use serverUrl in the Antigravity MCP config ([1de3c72](https://github.com/aiven/aiven-ai-plugins/commit/1de3c722b4dc137f4accb25c9f98829d069788c9))

## 1.0.6

- Added the Antigravity plugin (`.antigravity-plugin/plugin.json`, `mcp_config.json`).
- Fixed the Cursor `plugin.json` so it passes template validation.
- Aligned the Claude, Cursor and Antigravity manifests on version 1.0.6.

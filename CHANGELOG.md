# Changelog

All notable changes to the Aiven plugin and its skills are recorded here. From 1.0.7 onwards, [release-please](https://github.com/googleapis/release-please) writes this file from the commit messages on `main`.

## [1.1.0](https://github.com/aiven/aiven-ai-plugins/compare/v1.0.6...v1.1.0) (2026-12-15)


### Features

* attach skill archives and a discovery index to each release ([fecca20](https://github.com/aiven/aiven-ai-plugins/commit/fecca20f3b1220349886ed33cea4cc074bf7eeaf))


### Bug Fixes

* add license and remove logo param ([#4](https://github.com/aiven/aiven-ai-plugins/issues/4)) ([914b798](https://github.com/aiven/aiven-ai-plugins/commit/914b79822770399614441ddd6e472bd7c206bd2e))
* check service state without printing secrets and keep the skill description to Aiven ([960b1d5](https://github.com/aiven/aiven-ai-plugins/commit/960b1d5768502b4c56f21caef00ac4c65856f97f))
* make cursor plugin.json pass template validation ([634f41d](https://github.com/aiven/aiven-ai-plugins/commit/634f41d6852957cb9280e9245f2ea6f74645b4f1))
* make cursor plugin.json pass template validation ([ae919a3](https://github.com/aiven/aiven-ai-plugins/commit/ae919a314baaf7421cf7e92d79bc28e175128b29))
* use serverUrl in the Antigravity MCP config ([1de3c72](https://github.com/aiven/aiven-ai-plugins/commit/1de3c722b4dc137f4accb25c9f98829d069788c9))

## 1.0.6

- Added the Antigravity plugin (`.antigravity-plugin/plugin.json`, `mcp_config.json`).
- Fixed the Cursor `plugin.json` so it passes template validation.
- Aligned the Claude, Cursor and Antigravity manifests on version 1.0.6.

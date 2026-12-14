# Contributing

Thanks for helping improve the Aiven plugin. [AGENTS.md](AGENTS.md) describes how the repository is organized and the rules for writing skills; this page covers the workflow.

## Making a change

1. Fork the repository and create a branch from `main`.
2. Make your change. For a new skill, add `skills/aiven-<name>/SKILL.md` and put any detail in `skills/aiven-<name>/references/`.
3. Install the tools and run the checks from the `tools/` folder:

   ```bash
   cd tools
   npm ci
   npm run validate
   ```

4. Test the change in at least one host. See [Local development](README.md#local-development) for how to load the plugin from your checkout.
5. Open a pull request. Describe what changed, which host and prompts you tested with, and what the agent did.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/): `feat:` for new skills or behaviour, `fix:` for corrections, `docs:` for documentation only and `chore:` for tooling. release-please uses them to choose the next version and write the changelog, so don't change version numbers by hand.

## Reporting problems

Open an issue with the host you used, the prompt, and what the agent did. For security issues, follow [SECURITY.md](SECURITY.md) instead.

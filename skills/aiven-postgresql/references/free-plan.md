# The free plan

Aiven for PostgreSQL has a free plan with no time limit and no credit card. The details below summarize https://aiven.io/docs/products/postgresql/concepts/pg-free-tier.md; check that page if something here looks out of date.

## What it includes

- One node with 1 CPU, 1 GB RAM and 1 GB of disk
- Backups, monitoring for metrics and logs, and PostgreSQL extensions

## Limits that affect apps

- **20 connections at most** (`max_connections`), some of them reserved by Aiven, and no connection pooling. Keep each app's pool small.
- **1 GB of disk.** Fine for development and small apps, not for large datasets or big vector indexes.
- **One free service of each type per organization.**
- **No VPC, static IPs or integrations,** and no support or SLA.
- **It may be powered off when idle:** if it isn't used in the first few hours after it starts, or after a period with no activity (Aiven sends a notification first). It can be powered back on at any time.
- **Aiven can change its cloud, region or configuration.** If the user needs a specific region or data residency guarantees, use a paid plan.

## Moving to a paid plan

Upgrading keeps the same service, data and connection details, so nothing has to migrate. It needs a payment method on the project's billing group. After confirming the new plan with the user, change it with the MCP server (`aiven_service_update` with `plan`), the CLI (`avn service update <name> --plan <plan>`), or in the Console from the service's **Overview** page with **Upgrade plan**.

Suggest a paid plan when the app needs more storage or connections, high availability, read replicas or a guaranteed region.

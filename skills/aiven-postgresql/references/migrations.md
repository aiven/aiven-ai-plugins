# Schemas and migrations

Aiven for PostgreSQL is standard PostgreSQL, so any migration tool that works with Postgres works here.

## Use the project's migration tool

- If the project already uses one (Prisma, Drizzle, Knex, TypeORM, Sequelize, Alembic, Django, Rails, Flyway, Liquibase, golang-migrate and so on), write a new migration with it and run it against `DATABASE_URL`.
- If the project has none, pick the one that fits its language and framework, and tell the user which you chose.
- Commit the migration files. Never commit `.env` or the CA file.
- Make sure the tool connects with TLS and the CA (see [connect-and-env.md](connect-and-env.md)). Some tools read the URL from a different variable, such as `DIRECT_URL` for Prisma; point it at the same value.

## Defaults

- The default database is `defaultdb` and the admin user is `avnadmin`.
- The app can keep using `avnadmin`, or you can create a dedicated user and database in a migration if the user wants least-privilege access.

## When to use the MCP SQL tools

If the Aiven MCP server is connected, `aiven_pg_write` runs one statement at a time and blocks `DROP`, `TRUNCATE`, `GRANT` and `REVOKE`. Use it for small one-off changes or checks, not for the app's schema: changes made only through it aren't recorded in the project and won't be applied to other environments. Use `aiven_pg_read` to check the result of a migration, for example by querying `information_schema.tables`.

## Destructive changes

Ask the user before running anything that drops or rewrites data: dropping tables or columns, changing column types, or deleting rows in bulk.

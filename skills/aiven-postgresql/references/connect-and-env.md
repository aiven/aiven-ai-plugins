# Connect an app to Aiven for PostgreSQL

## 1. Get the connection details into `.env`

The app needs two things: the connection string and the project's CA certificate. Write both to files that are listed in `.gitignore`, and don't print them in the chat.

```
DATABASE_URL=postgres://avnadmin:<password>@<host>:<port>/defaultdb?sslmode=require
PGSSLROOTCERT=./aiven-ca.pem
```

Where the values come from depends on how the service was created:

- **Claimable project:** they are already in `.env` and `aiven-ca.pem`, written when the project was created. The password can't be fetched again, so don't overwrite them.
- **Aiven account, with the `avn` CLI:** write them straight to the files, without printing them:

  ```bash
  echo "DATABASE_URL=$(avn service get <name> --json | jq -r '.service_uri')" >> .env
  avn service ca get <name> --target-filepath aiven-ca.pem
  echo "PGSSLROOTCERT=./aiven-ca.pem" >> .env
  ```

- **Aiven account, with the MCP server:** if `aiven_service_connection_info` is available, call it with the project and service name and write its `service_uri` and `ca_cert` to `.env` and `aiven-ca.pem`. If it isn't, the MCP connection hides credentials. Use the CLI if it's available. Otherwise ask the user to copy the **Service URI** and the **CA certificate** from the service's **Overview** page in the Aiven Console into `.env` and `aiven-ca.pem`. Turning on credentials in the MCP connection is meant for development only; leave that choice to the user.

If the project already has a `DATABASE_URL` the user wants to keep, ask before replacing it, or use another variable name.

## 2. Wait until the database accepts connections

A new service takes a few minutes to start. Test the connection rather than guessing:

- Run `SELECT 1` with `DATABASE_URL` and the CA, using `psql` or the project's driver.
- If the server isn't reachable yet, retry with increasing gaps (for example 5, 10, 20, 40 and 60 seconds), for up to about 5 minutes. You can also check that `state` is `RUNNING` (MCP: `aiven_service_get`; CLI: `avn service get <name> --format '{state}'`).
- Meanwhile, carry on with work that doesn't need the database, such as writing the schema or migrations.
- If it still fails after about 5 minutes, tell the user what you created and that the database isn't responding yet. Don't create another service.
- **Claimable project:** if `AIVEN_CLAIMABLE_POWEROFF` in `.env` has passed, the service has been powered off at the end of its build window. Don't retry: the human needs to claim the project and power the service on. See the aiven-getting-started skill's `references/claimable-project.md`.

## 3. Connect with TLS verification on

Aiven requires TLS and signs the server certificate with a project CA, not a public one.

- Verify against the CA file. Don't disable verification, and don't rely on the system trust store.
- With `psql` and libpq-based drivers (Python `psycopg`, Ruby `pg`, Go `pgx`), set `PGSSLROOTCERT` or add `sslrootcert=./aiven-ca.pem` to the URL, and use `sslmode=verify-full`.
- With node-postgres (`pg`), remove `sslmode` from the URL and pass `ssl: { ca: fs.readFileSync("./aiven-ca.pem", "utf8"), rejectUnauthorized: true }`.
- In serverless or container deploys where files are awkward, store the CA's PEM text in a secret and pass it to the driver.

Code samples for many languages: https://aiven.io/docs/products/postgresql/howto/list-code-samples.md

## Connection limits

Each plan has a fixed `max_connections`, and Aiven reserves some of them for its own use. The free plan has 20 and no connection pooling, so open few connections:

- Use one small connection pool per app process (2–5 connections), not one connection per request.
- In serverless functions, create the client outside the handler so it's reused.
- On paid plans, add a PgBouncer connection pool if the app opens many connections (MCP: `aiven_pg_bouncer_create`; CLI: `avn service connection-pool-create`).

Limits per plan: https://aiven.io/docs/products/postgresql/reference/pg-connection-limits.md

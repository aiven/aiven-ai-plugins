# Create a claimable project

A claimable project is a temporary Aiven project with one PostgreSQL service on the Free plan, created without an account. The agent gets connection details and an access token. A human claims the project into their own Aiven organization before it expires.

Two times matter:

- **Power-off:** the service is powered off a set time after the project is created (60 minutes today). Nothing is lost, but the database stops accepting connections until someone powers it back on, and only the human can do that, after claiming.
- **Deletion:** an unclaimed project and its data are deleted at its `expire_time`.

All calls go to `https://api.aiven.io/v1`. You only need an HTTP client. The examples use `curl` and `jq`; use Python or Node if `jq` isn't installed.

## 1. Get the claimer's email

The API needs the email address of the only person who may claim the project. They must sign in to Aiven with this address, verified, to claim it.

- If the human is there, ask once for the address they want to use.
- If nobody can answer, use `git config user.email`.
- If there's no address at all, stop and tell the human you need one. Don't make one up.

## 2. Create the project

```bash
curl -sS -X POST https://api.aiven.io/v1/claimable/project \
  -H 'Content-Type: application/json' \
  -d '{"email": "person@example.com", "service_type": "pg"}' \
  -o .aiven-claimable.json
```

- `service_type` must be `pg`.
- `project_name` (pattern `^[a-z][-a-z0-9]{0,62}$`) and `service_name` (pattern `^[a-z][-a-z0-9]{0,63}$`) are optional. Leave them out unless the user asked for names; the API generates them.
- The response is written to a file so the password never appears in your output. Add `.aiven-claimable.json` to `.gitignore` before you run this, and delete the file once `.env` is written.

A successful response holds:

| Field | Use |
| --- | --- |
| `project_name` | Needed for every later call. |
| `expire_time` | When the project and its service are deleted unless claimed. |
| `access_token` | Bearer token for reading the project and getting claim links. Valid until `expire_time` at most, and stops working once the project is claimed. |
| `service.service_name`, `service.state` | The service usually starts in `REBUILDING`. |
| `service.service_connection_details` | `host`, `port`, `user`, `password`, `ca_certificate` (PEM) and `service_uri`. |

## 3. Save the connection details

Do this immediately. The password is only in the create response and can't be fetched again.

```bash
jq -r '.service.service_connection_details.ca_certificate' .aiven-claimable.json > aiven-ca.pem
{
  echo "DATABASE_URL=$(jq -r '.service.service_connection_details.service_uri' .aiven-claimable.json)"
  echo "PGSSLROOTCERT=./aiven-ca.pem"
  echo "AIVEN_CLAIMABLE_PROJECT=$(jq -r '.project_name' .aiven-claimable.json)"
  echo "AIVEN_CLAIMABLE_TOKEN=$(jq -r '.access_token' .aiven-claimable.json)"
  echo "AIVEN_CLAIMABLE_EXPIRES=$(jq -r '.expire_time' .aiven-claimable.json)"
  echo "AIVEN_CLAIMABLE_POWEROFF=$(date -u -d '+60 minutes' +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -v+60M +%Y-%m-%dT%H:%M:%SZ)"
} >> .env
rm .aiven-claimable.json
```

- Make sure `.env` and `aiven-ca.pem` are in `.gitignore`.
- If the project already has a `.env` with a `DATABASE_URL` the user wants to keep, ask before replacing it, or use another variable name.
- Keep `AIVEN_CLAIMABLE_TOKEN`: any later agent session in this project can use it to get a fresh claim link until the project expires.
- `AIVEN_CLAIMABLE_POWEROFF` records when the build window ends, so a later session knows too.

## 4. Build within the window

The service is usually still starting when the create call returns. To wait for it, connect your app and run migrations, use the aiven-postgresql skill: see its `references/connect-and-env.md`. If that skill isn't installed, retry `SELECT 1` with increasing gaps for up to about 5 minutes, and don't create a second project if it isn't ready yet.

Then plan for the power-off:

- Show the claim link (step 5) as soon as the service is running, so the human can claim before the window closes.
- Do the work that needs the database first: schema, migrations, test data, a first run of the app.
- Keep the schema and migrations in the project's files, not only in the database, so the work is easy to see and repeat.
- After `AIVEN_CLAIMABLE_POWEROFF`, connections fail because the service is powered off, not because something broke. Stop retrying, don't create a second project, and tell the human they need to claim the project and power the service on to continue. You can keep working on anything that doesn't need the database.

## 5. Get a claim link and show it

```bash
PROJECT=$(grep '^AIVEN_CLAIMABLE_PROJECT=' .env | cut -d= -f2-)
TOKEN=$(grep '^AIVEN_CLAIMABLE_TOKEN=' .env | cut -d= -f2-)
curl -sS "https://api.aiven.io/v1/claimable/project/$PROJECT" \
  -H "Authorization: Bearer $TOKEN"
```

The response has `claim_url`, `expire_time` and the service names. A claim link is valid for up to 30 minutes, so:

- Get a new one every time you show it. Never reuse an old link.
- Show it as soon as the service exists, not only at the end of the task.
- Tell the human: the link expires within 30 minutes and they can ask you for a new one; they must sign in with the email address you gave; the database is powered off at `AIVEN_CLAIMABLE_POWEROFF`; and the project is deleted at `expire_time` unless they claim it.
- Tell them the database runs in the EU, and that after claiming they can choose their own cloud and region.

Claiming happens in the Aiven Console. The person signs in, or signs up, with that email and picks an organization where they're an admin. No payment method is needed, and the service stays on the Free plan. You can't claim on their behalf.

An organization can have one free PostgreSQL service. If it already has one, the claim fails: the human can claim into another organization where they're an admin, or upgrade the existing free service to the Developer tier (from $5 a month) and claim again.

## 6. Before any production deploy

Make claiming the next step. Show a fresh claim link and wait for the human to claim the project before you deploy anything that depends on this database. An unclaimed project is deleted at `expire_time`, taking its data with it.

## After the claim

Once the project is claimed, the access token stops working and reading the project fails. The service now belongs to the human's organization.

- Remove `AIVEN_CLAIMABLE_TOKEN`, `AIVEN_CLAIMABLE_EXPIRES` and `AIVEN_CLAIMABLE_POWEROFF` from `.env`. `DATABASE_URL` and the CA file keep working.
- If the service was powered off, claiming doesn't power it on. The human can power it on in the Console, or you can once connected: MCP `aiven_service_update` with `powered: true`, or `avn service update <name> --power-on`.
- To manage the service from here on, connect the Aiven MCP server or the `avn` CLI with the human's account: follow [authenticate.md](authenticate.md).

## When a call fails

Error responses explain what went wrong. Read them, act on what they say, and tell the human if you can't fix it. In particular:

- **The request was invalid**, for example a name that doesn't match its pattern: fix it and retry. If a name is taken, leave out `project_name` and `service_name` so the API generates them.
- **A temporary error or rate limit:** wait a minute and retry once. If it fails again, report the error.
- **Claimable projects aren't available:** tell the human to sign up at https://console.aiven.io/signup, then follow [authenticate.md](authenticate.md).
- **The token has expired or the project has expired:** no new claim links can be made. Tell the human, and offer to create a new project if the old one is gone.
- **Never create a second project** to work around an error on the first, unless the first has expired or the human asks for a new one.

# Create a claimable project

A claimable project is a temporary Aiven project with one PostgreSQL service, created without an account. The agent gets connection details and an access token. A human claims the project into their own Aiven organization before it expires. Unclaimed projects are deleted at their `expire_time`.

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
  -o .aiven-claimable.json -w '%{http_code}\n'
```

- `service_type` must be `pg`.
- `project_name` (pattern `^[a-z][-a-z0-9]{0,62}$`) and `service_name` (pattern `^[a-z][-a-z0-9]{0,63}$`) are optional. Leave them out unless the user asked for names; the API generates them.
- The response is written to a file so the password never appears in your output. Add `.aiven-claimable.json` to `.gitignore` before you run this, and delete the file once `.env` is written.

A `201` response holds:

| Field | Use |
| --- | --- |
| `project_name` | Needed for every later call. |
| `expire_time` | When the project and its service are deleted unless claimed (12 hours after create). |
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
} >> .env
rm .aiven-claimable.json
```

- Make sure `.env` and `aiven-ca.pem` are in `.gitignore`.
- If the project already has a `.env` with a `DATABASE_URL` the user wants to keep, ask before replacing it, or use another variable name.
- Keep `AIVEN_CLAIMABLE_TOKEN`: any later agent session in this project can use it to get a fresh claim link until the project expires.

## 4. Start using the database

The service is usually still starting when the create call returns. To wait for it, connect your app and run migrations, use the aiven-postgresql skill: see its `references/connect-and-env.md`. If that skill isn't installed, retry `SELECT 1` with increasing gaps for up to about 5 minutes, and don't create a second project if it isn't ready yet.

Then come back here to show the claim link.

## 5. Get a claim link and show it

```bash
PROJECT=$(grep '^AIVEN_CLAIMABLE_PROJECT=' .env | cut -d= -f2-)
TOKEN=$(grep '^AIVEN_CLAIMABLE_TOKEN=' .env | cut -d= -f2-)
curl -sS "https://api.aiven.io/v1/claimable/project/$PROJECT" \
  -H "Authorization: Bearer $TOKEN"
```

The response has `claim_url`, `expire_time` and the service names. A claim link is valid for only a few minutes, so:

- Get a new one every time you show it. Never reuse an old link.
- Show it as soon as the service exists, not only at the end of the task.
- Tell the human: the link expires within minutes and they can ask you for a new one; they must sign in with the email address you gave; the project is deleted at `expire_time` unless they claim it.
- Tell them the database runs in the EU, and that after claiming they can choose their own cloud and region.

Claiming happens in the Aiven Console. The person signs in, or signs up, with that email and picks an organization they administer. A new account gets a trial automatically. You can't claim on their behalf.

## 6. Before any production deploy

Make claiming the next step. Show a fresh claim link and wait for the human to claim the project before you deploy anything that depends on this database. An unclaimed project is deleted at `expire_time`, taking its data with it.

## After the claim

Once the project is claimed, reading it returns `404` and the access token stops working. The service now belongs to the human's organization.

- Remove `AIVEN_CLAIMABLE_TOKEN` and `AIVEN_CLAIMABLE_EXPIRES` from `.env`.
- To manage the service from here on, connect the Aiven MCP server with the human's account: follow [authenticate.md](authenticate.md).

## Errors

| Call | Status | Meaning | What to do |
| --- | --- | --- | --- |
| Create | `400` | Invalid request | Check the body: `email` and `service_type: "pg"` are required, and names must match the patterns. |
| Create | `403` | Service type not available | Stop, and tell the human that claimable projects can't create this service right now. |
| Create | `404` | Claimable projects are turned off | Tell the human to sign up at https://console.aiven.io/signup, then follow [authenticate.md](authenticate.md). |
| Create | `409` | Project name taken | Retry without `project_name` and `service_name`. |
| Create | `429` or `5xx` | Rate limited or temporary error | Wait a minute and retry once. If it fails again, report the error. |
| Read | `401` | Token missing, wrong or expired | Check `AIVEN_CLAIMABLE_TOKEN`. If it has expired, no new claim links can be made: tell the human. |
| Read | `404` | Project claimed, missing or feature turned off | If the human says they claimed it, follow "After the claim". Otherwise report it. |
| Read | `410` | Past `expire_time` | The project is being deleted. Tell the human the database is gone, and offer to create a new one. |

Error responses have a `message` and an `errors` array with an `error_code` for each error.

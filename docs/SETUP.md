# Gatekeeper operator setup

Use the [README](https://github.com/Zuriel-Labs/gatekeeper/blob/main/README.md) as the end-to-end checklist. These commands describe the CLI-based build in this checkout. If you already have a service, first identify its installed version and use the corresponding instructions. Do not overwrite an existing instance's configuration, keys, or Google grant.

## Install and configure

For containers, use [Docker or Podman](PODMAN_DEPLOYMENT.md) and treat commands in this guide as commands to run in that service's environment. For a native installation, check out the release or commit you intend to run. From the checkout, with Python 3.11+ and `uv`:

```sh
uv sync
cp .env.example .env
chmod 600 .env
```

Alternatively, install the selected checkout in a Python virtual environment with `pip install .` and run `gatekeeper` with that environment active instead of `uv run --no-sync gatekeeper`.

Set `GATEKEEPER_GOOGLE_CLIENT_ID` and `GATEKEEPER_GOOGLE_CLIENT_SECRET` in the protected environment, and enable only required modules: `GATEKEEPER_{DRIVE,GMAIL,CALENDAR,FORMS,APPSSCRIPT}_ENABLED`. Set at least one before authorizing; the CLI can request fallback scopes when no modules are selected. Keep the bind address at loopback for a same-host install. Set `GATEKEEPER_MCP_ALLOWED_HOSTS` to a JSON array of the additional Host values received by MCP. An entry without a port is expanded to the configured Gatekeeper port; when a proxy preserves a different Host value, configure the proxy and allowlist to agree; do not disable host validation. For an existing instance, inspect its configured list before changing it.

Use a consistent working directory and secret source for CLI and service. Persist the configured database, `GATEKEEPER_GOOGLE_TOKEN_FILE`, and the encryption key, whether injected or stored in `gatekeeper_secrets.json` in the working directory. Protect local state, backups, and first-start logs: initialization may print a generated admin password or bootstrap key. Set a unique admin password through the secret store or retrieve the generated one privately. Do not assign the bootstrap key to agents.

## Configure Google OAuth

1. In the [Google Cloud console](https://console.cloud.google.com/), create or select a project you administer. In the [API Library](https://console.cloud.google.com/apis/library), enable the APIs you intend to use. For the Drive module's editor operations, enable the applicable Sheets, Docs, and Slides APIs in addition to Drive. Enable Gmail, Calendar, Forms, or Apps Script only if needed.
2. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), configure Branding and Audience for the intended Google account. For an external app in Testing, add the account as a test user. Check organization restrictions and Google's [app verification guidance](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview) before relying on production access. External Testing refresh tokens for Workspace scopes can expire after seven days; see [Google's token expiration rules](https://developers.google.com/identity/protocols/oauth2#expiration).
3. In **Data Access**, review the scopes requested by the enabled modules in your checkout (`gatekeeper/modules/`); the CLI requests module-level scope sets, not individually selected route scopes. The table below describes this checkout. If the requested grant is too broad, stop and review the deployment design; limiting a key does not narrow Google's grant.
4. In **Clients**, create a **Desktop app** client for `gatekeeper auth --flow desktop`, then configure that client's ID and secret privately. The installed-app loopback redirect is not your production hostname. For a build with browser-based owner sign-in, use that build's documented Web application client and exact callback instead; do not reuse this desktop client for it.

| Module | Scope |
|---|---|
| **Drive** | `https://www.googleapis.com/auth/drive` |
| **Drive** | `https://www.googleapis.com/auth/spreadsheets` |
| **Drive** | `https://www.googleapis.com/auth/documents` |
| **Drive** | `https://www.googleapis.com/auth/presentations` |
| **Gmail** | `https://www.googleapis.com/auth/gmail.modify` |
| **Gmail** | `https://www.googleapis.com/auth/gmail.send` |
| **Gmail** | `https://www.googleapis.com/auth/gmail.compose` |
| **Gmail** | `https://www.googleapis.com/auth/gmail.settings.basic` |
| **Calendar** | `https://www.googleapis.com/auth/calendar` |
| **Calendar** | `https://www.googleapis.com/auth/calendar.events` |
| **Forms** | `https://www.googleapis.com/auth/forms.body` |
| **Forms** | `https://www.googleapis.com/auth/forms.body.readonly` |
| **Forms** | `https://www.googleapis.com/auth/forms.responses.readonly` |
| **Apps Script** | `https://www.googleapis.com/auth/script.projects` |
| **Apps Script** | `https://www.googleapis.com/auth/script.projects.readonly` |
| **Apps Script** | `https://www.googleapis.com/auth/script.deployments` |
| **Apps Script** | `https://www.googleapis.com/auth/script.deployments.readonly` |
| **Apps Script** | `https://www.googleapis.com/auth/script.processes` |
| **Apps Script** | `https://www.googleapis.com/auth/script.metrics` |


## Authorize the account

- **Browser and CLI on the same machine:** Run `uv run --no-sync gatekeeper auth --flow desktop`. Sign in in the browser and complete consent. The browser returns to a local loopback listener; no public callback or DNS change is needed.
- **Headless or containerized service:** The desktop command in this checkout offers a manual loopback prompt when neither `DISPLAY` nor `WAYLAND_DISPLAY` is set. If using it, the account owner enters the redirect only into the private interactive terminal running the command. If Google rejects the flow, do not bypass provider checks. Use the same Gatekeeper build on a trusted workstation with a browser, the same OAuth client/module settings and the service's encryption key injected securely, then provision the resulting encrypted token at the configured service path over a trusted channel. Restrict access on both hosts and remove staging copies. Never transfer the encrypted token and its unlocking key together through chat or shared storage.
- **Limited-input OAuth:** Do not recommend `--flow device` for typical Workspace scopes; Google's [allowed scope list](https://developers.google.com/identity/protocols/oauth2/limited-input-device#allowedscopes) is narrower and this flow requires a different client type.

Verify the CLI reports success and then check authorization in the running service. Restart or reload through the deployment's supervisor if needed. Revisit consent only when the actual OAuth grant or credential state requires it.

## Start and verify

Run `uv run --no-sync gatekeeper serve` for a native foreground service. The service initializes the database and seeds policies; `gatekeeper init` can perform initialization explicitly. On a systemd host, use `gatekeeper service --help` to choose user or system scope, and verify the resulting unit's working directory, runtime identity, and environment from the service configuration. Containers should use their own supervisor.

```sh
curl --fail --silent --show-error http://127.0.0.1:8080/health
```

Expect an `ok` status and the running version. Open `/admin/` over the trusted admin path, check **Auth Status**, review **Modules** and route policies, and issue a restricted key in **API Keys**. For the final client checks, return to [steps 5 and 6 of the README](https://github.com/Zuriel-Labs/gatekeeper/blob/main/README.md#5-connect-the-agent). See [upgrading](UPGRADING.md) and [security](https://github.com/Zuriel-Labs/gatekeeper/blob/main/SECURITY.md) before routine operations.

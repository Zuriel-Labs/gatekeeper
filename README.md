# Gatekeeper

Gatekeeper is a self-hosted policy gateway for Google Workspace. It exposes supported Drive (including Sheets, Docs, and Slides), Gmail, Calendar, Forms, and Apps Script operations over REST and MCP. Google OAuth authorizes Gatekeeper to access an account; Gatekeeper's route policies and API keys separately control what an agent can do with that access.

## Set up Gatekeeper with an agent

**Start here whether you are installing a new instance or connecting to an existing one.** As the guiding agent, explain what each step changes, do only the work you are authorized to do, and pause for the human to sign in, consent, or enter a secret. Never ask them to paste passwords, API keys, OAuth secrets, authorization codes, or redirect URLs into chat. Keep them out of prompts, tool arguments, logs, and source control. Use a secure terminal or the platform's secret-injection mechanism.

### 1. Choose the setup path

Find out what the user wants the agent to do, which Google account and apps it needs, who administers Gatekeeper, and where the agent actually runs. Identify separately how the administrator reaches the UI and how the agent reaches the API — these may be different addresses.

- **Existing service:** Ask its administrator for the installed version, supported auth and client options, agent endpoint, allowed apps/operations, and a safe way to provision a dedicated key. Verify the existing Google connection and policy with the administrator; do not reinstall, reauthorize, or open firewall ports just to attach an agent. Continue at step 4 if the service is already configured.
- **New native install:** Choose an identified release or commit and follow [native setup](docs/SETUP.md#install-and-configure). Python 3.11+ is required for source installs. Use `gatekeeper serve` for an interactive run or a supported supervisor for a persistent service.
- **New container install:** Use [Docker or Podman](docs/PODMAN_DEPLOYMENT.md), building from a checked-out release or using a verified compatible image. Persist the database, OAuth token, and encryption secrets outside the disposable container.
- **Other managed deployment:** Use that platform's process, secret, storage, and ingress configuration. The same checks apply: stable state, consistent settings for the server and CLI, a reachable endpoint, and no unnecessary public routes. Use the documentation matching the installed version; do not assume every build has the same sign-in or key-management UI.

Prefer loopback for same-host access. For remote access, use a trusted private network or a controlled HTTPS reverse proxy. Keep the admin surface private. Test reachability from the **agent runtime**, not just the browser or the Gatekeeper host. A web page loading is not proof that MCP or REST is reachable.

### 2. Register and authorize Google Workspace

For the CLI OAuth flow in this repository, follow [Google Cloud setup and authorization](docs/SETUP.md#configure-google-oauth): enable the APIs required by the user's tasks, configure the consent audience, create a **Desktop app** OAuth client, and privately configure its client ID and secret. Enable only the needed modules before running `gatekeeper auth`. Have the user sign in as the intended account and review what Google is asking them to grant. The CLI loopback callback is **not** the agent endpoint and does not require public ingress. For a headless host or container, follow the headless branch of the guide; Google's limited-input flow is not a general Workspace substitute.

### 3. Start and check the service

Start Gatekeeper with its deployment's supervisor or `gatekeeper serve`. Check `GET /health` from a trusted network path; expect HTTP 200 and `status: ok`. Then have the administrator open `/admin/` using that deployment's admin authentication and check **Auth Status** for the Google connection. Health alone does not verify OAuth. Make sure the running process uses the same token path, encryption key, module settings, and state as the authorization command. If a proxy fronts MCP, it must support the SSE connection and its message POST route.

### 4. Review policies and issue a dedicated key

Have the administrator review enabled modules and individual route policies before issuing one key for this agent. Select the smallest app/operation set that meets the user's goal. In builds with module-level keys, use **API Keys** or `gatekeeper key create --name workspace-agent --permissions drive` (replace `drive` with the authorized modules). Disable unneeded routes such as send, delete, or empty trash according to the deployment's access policy. Do not give the agent a bootstrap or wildcard key by default. If the deployed build offers operation-level presets, review the actual saved permissions rather than relying on the preset's label. Gatekeeper restrictions do not reduce Google's underlying OAuth grant. Save the full key when first shown and provision it through the agent runtime's secret store.

### 5. Connect the agent

- **MCP:** Use the confirmed `…/mcp/sse` URL and a client that supports HTTP+SSE and custom headers. Set `X-Gatekeeper-API-Key` to the securely injected key. Use the client's own configuration format and secret-reference syntax, then reload the active profile if needed. See [MCP client setup](docs/MCP_SETUP_HUMAN.md) and [the agent guide](docs/MCP_SETUP_AGENT.md).
- **REST:** Use the confirmed API base URL and the same `X-Gatekeeper-API-Key` header. Choose a read endpoint from the [API reference](docs/API_REFERENCE.md) or [route catalog](docs/ROUTES.md). Keep the key out of URLs and diagnostic output.

### 6. Verify permission, not just connectivity

From the active agent runtime, discover the MCP tools (if using MCP), inspect the live schema, and run one narrow, read-only call using the dedicated key. For Drive, try `drive__files_list` or `GET /api/v1/drive/files/list` with `page_size=1` and `fields=files(id)`. Report the operation and result, not the user's data. For a workflow that lists items and then opens them, test those as separate operations: a successful list does not prove get is allowed. For each required app or transport, distinguish **verified**, **failed**, and **not tested**. Do not send email, mutate production data, or widen access as a setup test.

If a call fails, record the time, transport, operation, and sanitized error. Check reachability and SSE vs. Streamable HTTP first; then credential injection for `401`; then module, route, key permission, and Google scope separately for `403`. A `403` alone does not mean the user must reconnect Google. See [error recovery](docs/AGENT_ERRORS.md). Finish by telling the user which actions were verified, how an administrator can revoke the key, and what remains blocked.

## Reference

- [Operator setup](docs/SETUP.md) · [Container deployment](docs/PODMAN_DEPLOYMENT.md) · [Upgrades](docs/UPGRADING.md)
- [Architecture](docs/ARCHITECTURE.md) · [REST API](docs/API_REFERENCE.md) · [Routes](docs/ROUTES.md) · [Policy](docs/POLICY_REFERENCE.md)
- [Agent testing](docs/AGENT_TESTING.md) · [Module development](docs/MODULE_DEVELOPMENT.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

Created by Brimdor. Gatekeeper is released under the [MIT License](LICENSE).

---
title: Documentation
home: true
---

# Gatekeeper

Gatekeeper sits between your agents and Google Workspace, giving each agent scoped access through REST and MCP.

[Get Started](get-started.html) [Browse Reference](#reference)

## Start Here

Choose [Manual or Agent setup](get-started.html) for a new installation or an existing service. If you already know your setup path, choose a guide below.

## Deploy

- [Native Installation](SETUP.md) Install the service and configure Google OAuth.
- [Docker Or Podman](PODMAN_DEPLOYMENT.md) Run Gatekeeper on a container host.
- [Upgrade An Instance](UPGRADING.md) Plan an update and check release notes.

## Connect An Agent

- [Configure An MCP Client](MCP_SETUP_HUMAN.md) Connect a human-managed client to the service.
- [Verify An Agent Connection](MCP_SETUP_AGENT.md) Check discovery and access from the active profile.
- [Test An Integration](AGENT_TESTING.md) Choose offline checks or a read-only acceptance test.

## Reference

- [REST API](API_REFERENCE.md) Look up authentication, requests, and responses.
- [Route Catalog](ROUTES.md) Find operations and input schemas by Workspace module.
- [Policy Configuration](POLICY_REFERENCE.md) Review how route rules transform requests.
- [Architecture](ARCHITECTURE.md) Trace a request through the gateway.
- [Module Development](MODULE_DEVELOPMENT.md) Add a Google API module.

## Troubleshooting

Use the [error handling guide](AGENT_ERRORS.md) to distinguish connection problems from authentication, scope, and policy failures.

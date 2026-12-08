---
title: Documentation
home: true
---

# Gatekeeper

Gatekeeper sits between your agents and Google Workspace, giving each agent scoped access through REST and MCP.

[Get started](https://github.com/Zuriel-Labs/gatekeeper#set-up-gatekeeper-with-an-agent) [Browse reference](#reference)

## Start here

Follow the [agent-led setup checklist](https://github.com/Zuriel-Labs/gatekeeper#set-up-gatekeeper-with-an-agent) for a new installation or an existing service. If you already know your setup path, choose a guide below.

## Deploy

- [Native installation](SETUP.md) Install the service and configure Google OAuth.
- [Docker or Podman](PODMAN_DEPLOYMENT.md) Run Gatekeeper on a container host.
- [Upgrade an instance](UPGRADING.md) Plan an update and check release notes.

## Connect an agent

- [Configure an MCP client](MCP_SETUP_HUMAN.md) Connect a human-managed client to the service.
- [Verify an agent connection](MCP_SETUP_AGENT.md) Check discovery and access from the active profile.
- [Test an integration](AGENT_TESTING.md) Choose offline checks or a read-only acceptance test.

## Reference

- [REST API](API_REFERENCE.md) Look up authentication, requests, and responses.
- [Route catalog](ROUTES.md) Find operations and input schemas by Workspace module.
- [Policy configuration](POLICY_REFERENCE.md) Review how route rules transform requests.
- [Architecture](ARCHITECTURE.md) Trace a request through the gateway.
- [Module development](MODULE_DEVELOPMENT.md) Add a Google API module.

## Troubleshooting

Use the [error handling guide](AGENT_ERRORS.md) to distinguish connection problems from authentication, scope, and policy failures.

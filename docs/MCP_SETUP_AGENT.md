# Gatekeeper MCP setup for agents

Read the [README walkthrough](https://github.com/Zuriel-Labs/gatekeeper/blob/main/README.md) first when guiding a new installation. If the human already has a working service, verify the existing endpoint and Google authorization with its administrator instead of reinstalling or reconnecting.

## Configure the client

Ask for nonsecret connection facts: the runtime's profile, confirmed MCP URL, expected apps and operations, and deployment version if known. Ask the human or administrator to provision a dedicated key through an approved secret store. Never ask for it in chat or spend tool calls guessing values. Follow [client setup](MCP_SETUP_HUMAN.md) for transport and header requirements. Treat the following as settings, **not** a client-specific config format:

```text
URL: https://gatekeeper.example.com/mcp/sse
Transport: SSE
Header name: X-Gatekeeper-API-Key
Header value: injected by the runtime from its secret store
```

Some builds expose an `api_key` field for legacy clients. Do not pass a secret through LLM-visible tool arguments; use header auth or choose a compatible client.

## Verify from the active profile

1. Initialize MCP and run `tools/list` (some clients call this `list_tools`). Inspect the required tool's actual `inputSchema`; do not hard-code a schema from an example.
2. Run one narrow read. Example: `drive__files_list` with `{"page_size": 1, "fields": "files(id)"}` if Drive is authorized. Do not inspect or echo returned data unless the user asks for a legitimate task that requires it.
3. Verify the exact operations the requested workflow needs. For example, a Gmail list result contains message IDs, but `gmail__messages_get` is a separate call; check its live schema for `message_id` and read metadata only for a setup probe. Discovery describes tools, not necessarily what a particular key may invoke.
4. Report the transport and operation tested, and state what has not been tested. Follow [agent error recovery](AGENT_ERRORS.md) for reachability, auth, route permission and scope failures. Do not borrow a different key, switch connectors, or widen permissions to work around a denial.

See [REST API](API_REFERENCE.md), [route catalog](ROUTES.md) and [integration testing](AGENT_TESTING.md).

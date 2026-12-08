# Connect a human-managed MCP client

If Gatekeeper is not installed or authorized yet, start with the [README checklist](https://github.com/Zuriel-Labs/gatekeeper/blob/main/README.md). This guide assumes the administrator has reviewed route policies and issued a dedicated key.

1. **Choose the address from the client runtime's perspective.** `http://127.0.0.1:8080/mcp/sse` works only if the client and published service share that loopback interface. For a remote client, use the administrator-provided private or HTTPS endpoint, for example `https://gatekeeper.example.com/mcp/sse`. An admin or sign-in URL is not automatically an MCP URL.
2. **Check client support.** The client needs remote HTTP+SSE and must send `X-Gatekeeper-API-Key` on MCP message requests. Streamable HTTP alone, or a client that only accepts local `stdio` commands, is not enough. Consult the client documentation rather than copying a config format from a different client.
3. **Configure the live runtime.** Set the confirmed URL, select SSE, and bind the header to the key through the client's secret store or protected environment. In setups with workspaces or profiles, change the one that actually runs the agent. Do not paste the key into conversation or embed it in the endpoint. Reload or restart only the relevant client runtime if needed.
4. **Verify a real read.** Discover tools, inspect a live input schema, and run one small read with the dedicated key. Report the operation/result, not the data. Follow [agent verification](MCP_SETUP_AGENT.md) and [error recovery](AGENT_ERRORS.md) if it fails.

For an operator diagnosing the connection: the default MCP endpoint is `GET /mcp/sse` with `POST /mcp/messages/` for messages. Both need to reach the same service. If host validation rejects the request, check the Host value that reaches Gatekeeper and configure the authorized host as described in [operator setup](SETUP.md#install-and-configure). Avoid putting an authentication header or key in a URL.

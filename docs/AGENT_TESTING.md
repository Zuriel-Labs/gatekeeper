# Gatekeeper agent integration testing

Use the [setup walkthrough](https://github.com/Zuriel-Labs/gatekeeper/blob/main/README.md) before testing. Run policy changes, revocation tests and live write probes only on a disposable instance and a dedicated Google test account.

## Offline checks

From the checkout and its development environment:

```sh
uv sync --extra dev
uv run --no-sync pytest -q tests/test_auth.py tests/test_mcp.py tests/test_mcp_auth.py
```

These tests cover Gatekeeper behavior without proving a real Google account has granted the required scopes. Use an isolated working directory and never point test processes at production state.

## Live, read-only acceptance

1. Confirm health from the relevant network, then check Google auth status privately. Start MCP discovery from the actual agent profile if testing MCP.
2. Make one scoped read on each needed transport using a dedicated key injected through the test runtime's secret store. A Drive example is `GET /api/v1/drive/files/list?page_size=1&fields=files(id)` or `drive__files_list` with `{"page_size": 1, "fields": "files(id)"}`. Use the live schema for other tools.
3. Verify the workflow's required operations independently; a list call does not test get. Report HTTP or MCP operation status without dumping Google data.
4. If a read fails, capture only sanitized metadata and follow [error recovery](AGENT_ERRORS.md). To test a denied or revoked key, use an isolated environment, not the active user key.

## Broader smoke tests

The checkout's `smoke_test.py` makes live calls and may change data. Read its options and behavior before running it. Use only a dedicated test account and disposable data, never unattended against a real user’s account. Keep routine CI on offline tests; authorization and production acceptance are separate checks.

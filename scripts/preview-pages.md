# Preview and check the documentation

From the repository root, use the same image digest as the GitHub Pages branch build. Podman is the default; for Docker, set `CONTAINER_ENGINE=docker`. The build copies `docs/` into a fresh temporary directory; it does not change Pages settings or require a GitHub token.

```sh
site=$(scripts/preview-pages.sh)
python3 -m http.server 8000 --bind 127.0.0.1 --directory "$site"
```

Open `http://127.0.0.1:8000/gatekeeper/`. Rebuild and restart the server after edits. Keep the printed `site` path for the next command in another terminal.

```sh
qa=$(mktemp -d)
npm install --prefix "$qa" --no-save --no-package-lock playwright@1.62.1 axe-core@4.11.1
"$qa/node_modules/.bin/playwright" install chromium --only-shell
NODE_PATH="$qa/node_modules" node scripts/qa-pages.cjs "$site" http://127.0.0.1:8000 "$qa/evidence"
NODE_PATH="$qa/node_modules" node scripts/qa-guided-start.cjs http://127.0.0.1:8000 "$qa/evidence/guided"
```

Use Node 22+ and Python 3. Pass an optional fourth argument pointing to the old published HTML directory (the one containing `index.html`) to check that existing pages and content anchors survive. The checker exits nonzero on a broken internal destination, lost anchor, overflow, missing keyboard outline, or detected text contrast failure. Review the PNGs and `report.json`, including inconclusive contrast checks, independently. External URLs are inventoried rather than automatically followed. The site does not ship these test dependencies.

The Markdown lives in `docs/`; shared markup, navigation and styles live in `docs/_layouts/` and `docs/assets/`. Keep the existing filenames, heading IDs and project prefix. When GitHub changes its branch-build image, compare the digest printed in the repository’s Pages build log before updating the preview pin.

**After an authorized merge:** wait for the Pages build of the merged SHA; open `/gatekeeper/` without signing in, follow Get Started to the on-site Manual and Agent choices, then open `/gatekeeper/SETUP.html`, `/gatekeeper/MCP_SETUP_AGENT.html`, `/gatekeeper/API_REFERENCE.html`, `/gatekeeper/ROUTES.html#summary`, and `/gatekeeper/AGENT_ERRORS.html` directly. Verify styled pages, visible keyboard focus, the route jump, and navigation back to setup. A local pass is not a deployment receipt.

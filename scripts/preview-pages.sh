#!/usr/bin/env bash
# Build only; print the local preview command. Never mounts the checkout or credentials.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d "${TMPDIR:-/tmp}/gatekeeper-pages.XXXXXXXX")
mkdir "$work/docs" "$work/site"
cp -R "${DOCS_SOURCE:-$root/docs}/." "$work/docs/"
engine=${CONTAINER_ENGINE:-podman}
# Exact image used by this repository's Pages run 48162234066.
image=ghcr.io/actions/jekyll-build-pages@sha256:6791ebfd912185ed59bfb5fb102664fa872496b79f87ff8b9cfba292a7345041
"$engine" run --rm -v "$work:/work:Z" -e GITHUB_WORKSPACE=/work \
  -e INPUT_SOURCE=docs -e INPUT_DESTINATION=site/gatekeeper \
  -e GITHUB_REPOSITORY=Zuriel-Labs/gatekeeper -e GITHUB_API_URL=https://api.github.com \
  -e INPUT_BUILD_REVISION="$(git -C "$root" rev-parse HEAD)" "$image" >&2
printf 'python3 -m http.server 8000 --bind 127.0.0.1 --directory %q\n' "$work/site" >&2
printf '%s\n' "$work/site"

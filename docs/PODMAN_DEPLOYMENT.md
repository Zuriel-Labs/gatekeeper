# Gatekeeper in Docker or Podman

Use this guide for the container-specific steps of the [setup checklist](https://github.com/Zuriel-Labs/gatekeeper/blob/main/README.md). The same model applies on any container host: build or choose a compatible image, inject settings, persist state, and expose only the required routes. Do not substitute sample names for an existing deployment's service or volume names.

## Prepare the stack

Check out the desired Gatekeeper revision. Copy `.env.example` to `.env`, protect the file, and follow the [operator setup](SETUP.md#configure-google-oauth) for Google and module settings. Keep `.env` out of build inputs and version control. The repository's `docker-compose.yml` builds from this checkout. For a published image, verify its source and platform and pin a compatible tag or digest instead of tracking `latest`.

The bundled Compose file maps host port `8080` on all interfaces. Before a fresh launch, edit the `ports` entry in `docker-compose.yml` to `"127.0.0.1:8080:8080"` for a loopback deployment. Set the `gatekeeper` service's `working_dir: /data` so generated `gatekeeper_secrets.json` shares the persistent volume with the database and token. Alternatively, inject stable admin, secret and encryption settings through your platform and retain them independently of the container. Do not change the working directory of an existing deployment without preserving its encryption key and other state first.

On a Docker host:

```sh
docker compose config --quiet
docker compose up -d --build
```

On a Podman host with a Compose provider:

```sh
podman compose config --quiet
podman compose up -d --build
```

Use your host's Compose provider syntax if it differs. For another orchestrator, reproduce the same settings without Compose: service port `8080`, a volume mounted at `/data`, working directory `/data` or explicit stable secrets, and a private ingress policy. Configure one instance per SQLite volume; do not share a volume between unrelated instances.

## Authorize and connect

Run `docker compose exec gatekeeper gatekeeper auth --flow desktop` (or replace `docker compose` with `podman compose`) for the [interactive headless flow](SETUP.md#authorize-the-account), or use the workstation authorization path described there. Run it only in a private terminal controlled by the account owner. Keep credentials out of shared logs. Reload through the deployment supervisor if needed and verify **Auth Status** on the running instance.

For a remote agent, supply an authorized, reachable endpoint. If using a reverse proxy, preserve the SSE stream without buffering it, allow the MCP message POST route, and set the MCP host allowlist for the hostname the application receives. Keep `/admin/` and associated admin routes private. Verify `/health` over an authorized path, then perform the [client acceptance check](https://github.com/Zuriel-Labs/gatekeeper/blob/main/README.md#6-verify-permission-not-just-connectivity).

## Preserve state during operations

- Back up the database consistently (stop writers or use a SQLite-aware backup), the encrypted Google token, and the secrets needed to restore the instance. Restrict backup access and test restoration in an isolated deployment.
- Recreate the container against the same state and settings when upgrading; follow [Upgrading](UPGRADING.md) for migration considerations. Deleting the volume is **not** a restart or upgrade procedure.
- Use the chosen container supervisor for boot and restart behavior, such as Compose restart policy or a Podman Quadlet on systemd. Confirm the runtime user, volume, and environment when changing supervisors.

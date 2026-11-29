# Azure VM sandbox OT trial

Local trial path: this PC’s Spring Boot API can send operational-test invoke to a container runner on an Azure VM. Cloud cutover and student-deny removal are out of scope for this trial.

## Architecture

| Piece | Role |
|---|---|
| Local API (`SANDBOX_ENABLED=true`) | OT via HTTPS to sandbox-runner; no open local worker |
| Azure VM | Docker Engine + `sandbox-runner` + sandbox image |
| Wake lease | Login (any role) starts/ensures the VM; OT refreshes a **15-minute** idle window; expiry deallocates the VM |
| Desktop apps | Stay on the open local worker (`sandbox.enabled=false`) |

Fail closed: when sandbox is on, OT never falls back to the local worker. While the VM is waking, OT fails with `Sandbox is starting. Try again in a few minutes.`

## One-time VM setup

1. Create a Linux VM (trial guidance: D2s_v4-class) in the same Azure region as the API when possible.
2. Install Docker Engine; add your user to the `docker` group.
3. Build and load images on the VM:
   - `backend-1.0.0-worker.jar` → sandbox image (`sandbox-image/Dockerfile`)
   - `sandbox-runner` image (`sandbox-runner/Dockerfile`)
4. Run the runner with Docker socket access (`/var/run/docker.sock`), public or tunneled HTTPS, and `SANDBOX_RUNNER_TOKEN`. The runner image ships the Docker CLI (`COPY --from=docker:27-cli`) for `docker cp` / `docker exec`; the socket alone is not enough.
5. Open firewall only to your PC (or use SSH tunnel to runner port 8090).
6. Confirm `GET https://<runner>/health` returns 200.
7. After rebuilding/redeploying the runner **and** worker image, recreate containers (restart the runner so the warm pool uses `sleep infinity` as ENTRYPOINT and `/work` tmpfs owned by UID 10001). Class upload uses `tar` pipe into `/work/submission`, not `docker cp`.

Optional local aid without Azure: `docker compose -f docker-compose.sandbox.yml up` (runner on this machine). Trial Definition of Done still expects the Azure VM path.

## Local API `.env` (this PC)

```env
SANDBOX_ENABLED=true
SANDBOX_REQUIRED=false
SANDBOX_RUNNER_URL=https://<runner-host>
SANDBOX_RUNNER_TOKEN=<shared-secret>

SANDBOX_WAKE_ENABLED=true
SANDBOX_WAKE_IDLE_MINUTES=15
AZURE_SUBSCRIPTION_ID=...
AZURE_SANDBOX_RESOURCE_GROUP=...
AZURE_SANDBOX_VM_NAME=...
```

Wake uses Azure CLI (`az vm start` / `az vm deallocate`) from the API process. Sign in with `az login` (or a service principal) on this PC before testing.

Leave `STUDENT_DENY_*` as you already run them for cloud; this trial does not remove deny.

## Smoke checklist

1. Deallocate the VM (or confirm it is stopped).
2. Log in on the local SPA (any role) — wake starts asynchronously.
3. When `/health` is up, upload or dry-run a lab with OT — results come from the runner.
4. Wait 15 minutes without OT — VM deallocates.
5. During wake, an OT attempt should show the starting message, not local-worker results.

## Related

- Plan: `docs/plans/2026-11-27-001-feat-azure-vm-sandbox-ot-trial-plan.md`
- Vocabulary: Sandbox wake lease in `CONCEPTS.md`
- Prior stage-3 design: `docs/plans/2026-09-15-001-feat-container-sandbox-invoke-plan.md`

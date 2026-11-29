# Sandbox worker image

Runs `backend-1.0.0-worker.jar` for operational testcase invoke inside an isolated container.

## Build

```bash
cd backend && mvn -q -DskipTests package
docker build -f sandbox-image/Dockerfile -t oop-autograder-sandbox-worker:latest sandbox-image \
  --build-context backend=backend/target
```

Or copy the worker JAR into this directory as `backend-1.0.0-worker.jar` and:

```bash
docker build -t oop-autograder-sandbox-worker:latest sandbox-image
```

## Runtime flags (applied by sandbox-runner)

The runner creates **idle** containers by overriding the image ENTRYPOINT to `sleep infinity` (keeps the container alive). OT sessions then `docker exec -i java -jar /opt/worker/worker.jar` so NDJSON stdin stays open. Do not rely on the image ENTRYPOINT as the container PID1 — that would exit on closed stdin.

Student classes are streamed with `tar` into `/work/submission` (not `docker cp`, which cannot write a tmpfs under a read-only rootfs). `/work` is a tmpfs owned by UID/GID **10001** (`sandbox`).

Limits:

- `--network none`
- Read-only root filesystem
- tmpfs at `/work` (`rw,size=64m,uid=10001,gid=10001,mode=0755`)
- `--memory 128m`, `--cpus 0.5`, `--pids-limit 64`
- Non-root `sandbox` user (UID/GID 10001)

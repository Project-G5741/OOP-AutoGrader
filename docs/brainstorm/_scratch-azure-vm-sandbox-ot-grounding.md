# Grounding dossier (extraction only) — revive container sandbox OT on Azure VM

## Git history pointers (deleted sandbox-runner)

```
0f6816f7 Feat[Grading]: Add container sandbox invoke via remote runner
Delegate testcase worker IPC to sandbox-runner over HTTP when SANDBOX_ENABLED=true. Adds transport layer, session lifecycle hardening, sandbox-image/runner modules, compose deploy, tests, and commons-codec for tarball creation.

49815a0d Feat[Grading]: Block student OT calls on Render without a second host
Render cannot spawn a container per test. The operational-test worker now denies student network, process, and filesystem calls when the deny flag is on, and cloud boot fails if that flag is required but left off.
```

## Live OT worker path (local worker only)

```20:23:backend/src/main/java/com/eiu/capstone/backend/grading/testcase/WorkerSessionFactory.java
    /** Operational tests always use the local worker. The container runner is gone. */
    public boolean isSandboxEnabled() {
        return false;
```

```16:18:backend/src/main/java/com/eiu/capstone/backend/grading/testcase/WorkerSessionFactory.java
    public WorkerSessionHandle open(Path submissionOrCompileRoot, int timeoutSeconds) {
        return WorkerSessionHandle.start(workerProcessClient, timeoutSeconds);
    }
```

```20:30:backend/src/main/java/com/eiu/capstone/backend/grading/AGENTS.md
| `grading/testcase/WorkerSessionFactory.java` | Always starts the local worker |
...
| `grading/testcase/InvocationRunner.java` | IPC facade: send one NDJSON request; no student `Class.forName` in the API |
```

```45:45:docs/solutions/architecture-patterns/operational-testcase-grading.md
**Pattern:** Operational invoke runs in a thin worker JAR. The API kills the process tree on timeout and respawns without releasing the slot. Student `URLClassLoader` parent is the platform loader. Stdout is capped at 65536 bytes. Worker env is allowlist (not a `/proc` or filesystem jail). On Render, `STUDENT_DENY_ENABLED=true` adds a Java deny policy for student frames only; a blocked call fails that test with `This call was blocked.` This PC and both desktop apps leave the flag off. See `docs/SANDBOX_RUNNER_DEPLOY.md`.
```

## Student deny (Render / cloud)

```3:16:docs/SANDBOX_RUNNER_DEPLOY.md
The Docker `sandbox-runner` is not part of the live path. Render cannot host a nested container, and this project does not run a second VM.

Operational tests (student upload, lecturer bulk grade, lecturer dry-run) run in the local `worker.jar`. On Render set both:
...
The policy is a Java `SecurityManager` on Temurin 21. It is not a cgroup, network namespace, or read-only filesystem.
```

```170:181:backend/src/main/java/com/eiu/capstone/backend/grading/testcase/WorkerProcessClient.java
    /**
     * Operational-test session command. Adds the student deny flags only when that mode is on.
     * Class-tab {@code --reflect} keeps {@link #productionCommand(String...)}.
     */
    public List<String> operationalCommand(String... workerArgs) {
        List<String> command = productionCommand(workerArgs);
        if (!studentDenyEnabled) {
            return command;
        }
        command.add(1, SECURITY_MANAGER_ALLOW);
        command.add(2, STUDENT_DENY_FLAG);
        return command;
    }
```

```12:20:backend/src/main/java/com/eiu/capstone/backend/grading/testcase/worker/StudentDenyPolicy.java
/**
 * Java-level deny for student operational-test code on the Render worker.
 * The harness is allowed through. Student frames cannot use the network,
 * start a process, or touch the filesystem except to read their own {@code .class} files.
 */
public final class StudentDenyPolicy {

    public static final String BLOCKED_MESSAGE = "This call was blocked.";
    public static final String SYSPROP = "app.grading.student-deny";
```

```34:37:backend/DEPLOY_RENDER.md
7. **Production — student deny on operational tests:** On the Render API set both:
   - `STUDENT_DENY_REQUIRED` = `true` (cloud boot fails if the policy flag is off)
   - `STUDENT_DENY_ENABLED` = `true`
   Upload, bulk grade, and lecturer dry-run then start the OT worker with a Java deny policy. ... There is no second host and no Docker runner.
```

## CONCEPTS — isolated worker / student deny

```104:111:CONCEPTS.md
### Isolated testcase worker
A separate JVM process that executes operational testcase target classes for **student upload** / **lecturer bulk** (when the lab has applicable OT) and **lecturer dry-run**, so a crash or unkillable loop cannot terminate the API JVM. ... On Render (`STUDENT_DENY_ENABLED=true`) the OT worker also installs a Java deny policy for student frames; a blocked call fails the test with `This call was blocked.` Class-tab `--reflect` and this PC / both desktop apps stay on the open worker. ...

### Student deny policy
Java-level deny installed only in the Render operational-test worker. Student frames cannot open a socket, start a process, or touch the filesystem except to read `.class` files under that test's classes directory. A blocked call fails the test with `This call was blocked.` ... It is not a kernel jail. See `docs/SANDBOX_RUNNER_DEPLOY.md`.
```

## Plan 2026-09-15 container sandbox (stage 3)

```17:21:docs/plans/2026-09-15-001-feat-container-sandbox-invoke-plan.md
- **Objective:** Run operational testcase invokes inside ephemeral containers that enforce CPU and memory limits, block outbound network, and jail filesystem access — without cold-start latency dominating uploads.
...
- **Execution:** Code. Prove network/fs/OOM containment and latency with backend tests plus a runnable `sandbox-runner` service.
```

```30:34:docs/plans/2026-09-15-001-feat-container-sandbox-invoke-plan.md
Operational testcase invokes move from a host-spawned worker JVM into ephemeral containers managed by a dedicated sandbox runner service. The Render API delegates invoke IPC to that runner, which maintains a warm pool so upload latency stays within today's ballpark.
```

```40:41:docs/plans/2026-09-15-001-feat-container-sandbox-invoke-plan.md
- **Stage 3 container sandbox for invoke only** (session-settled: user-directed — chosen over class-tab isolation, compile-out, full grading container, and thesis-alignment-only). **Governs R1–R4.**
- **Dedicated sandbox runner with warm pool** (session-settled: user-approved — chosen over same-host Docker on Render, managed SaaS sandbox, and Linux-namespace-only sandbox: Render API cannot spawn containers; strict latency requires reuse). **Governs R5–R8, R15.**
```

```75:83:docs/plans/2026-09-15-001-feat-container-sandbox-invoke-plan.md
- R1. Only operational testcase invoke runs inside the container sandbox. Class-tab reflection and javac compile stay in the API process.
...
- R5. The API on Render does not require a Docker socket; it delegates invoke work to a sandbox runner over an authenticated channel.
```

```164:172:docs/plans/2026-09-15-001-feat-container-sandbox-invoke-plan.md
- KTD1. **New `sandbox-runner/` deployable service with Docker Engine API access.** ...
- KTD8. **Production hosting: small Linux VM with Docker** (recommended Hetzner CX22 or DigitalOcean Basic 1GB). Render API calls runner over HTTPS (TLS via reverse proxy or Caddy on VM). Campus self-hosted VM is an acceptable substitute with the same contract. **Governs R5.**
- KTD9. **Feature flag `app.grading.sandbox.enabled` (default `false`).** When false, keep today's local `WorkerProcessClient` + `workerJvmSlot` path unchanged. When true, API uses `RemoteWorkerSessionClient`; no silent mixed mode.
```

```185:225:docs/plans/2026-09-15-001-feat-container-sandbox-invoke-plan.md
  participant Run as sandbox-runner VM
...
  subgraph vm [Runner VM]
    runner[sandbox-runner]
    pool[Warm pool 1-4]
```

## Plan 2026-11-15 student deny (runner removal)

```17:20:docs/plans/2026-11-15-004-feat-render-student-deny-plan.md
- **Objective:** On Render, stop student operational-test code from using the network, the filesystem, or a new process, without a second host.
- **Product authority:** This Product Contract. The Docker runner is not active scope.
```

```34:42:docs/plans/2026-11-15-004-feat-render-student-deny-plan.md
The container sandbox needs a host that can start Docker containers. Render does not give the API that privilege, and no second machine is available.
...
- **Runner leaves** (session-settled: user-directed — chosen over keeping the Docker runner as a second mode: nothing available can host it). Governs R10.
```

```100:102:docs/plans/2026-11-15-004-feat-render-student-deny-plan.md
**Runner**
- R10. Operational tests do not depend on a Docker runner or a second host. That mode is not part of the product.
```

```273:289:docs/plans/2026-11-15-004-feat-render-student-deny-plan.md
### U4. Remove the Docker runner
- **Goal:** Operational tests have one path. The remote runner cannot be switched back on.
...
- **Files:** ... `RemoteWorkerSessionClient.java` ... `sandbox-runner/`, `sandbox-image/`, `docker-compose.sandbox.yml` ...
- **Approach:**
  - Delete the remote session client, the runner module, the sandbox image, and the compose file
  - `WorkerSessionFactory` always starts the local worker
```

## Solutions — sandbox-runner era artifacts

```1:5:docs/solutions/test-failures/container-sandbox-hardening-review-test-failures.md
---
title: "Container sandbox hardening review caused backend and sandbox-runner test failures"
module: backend-grading-sandbox-runner
```

```30:35:docs/solutions/test-failures/container-sandbox-hardening-review-test-failures.md
After the container-sandbox invoke code review, follow-up hardening changes (stricter path mapping, remote-session lifecycle ordering, synchronized HTTP transport teardown, and sandbox-runner session cleanup) landed together with new unit tests.
...
- `sandbox-runner/` failures in `SessionServiceLifecycleTest` when exercising shutdown and TTL sweep behavior.
```

```77:83:docs/solutions/architecture-patterns/operational-testcase-grading.md
Operational invoke runs in an isolated worker JVM (local stage 2) or container sandbox (stage 3 when enabled). ... With sandbox disabled, remaining gaps are filesystem, network, same-UID `/proc`, and cgroup jail. Env allowlist is not host secret safety.
```

## Azure deploy.yml (Container Apps — API image only)

```23:32:.github/workflows/deploy.yml
      - name: Deploy Container App
        env:
          PRACTICE_BUNDLE_URL: ${{ secrets.PRACTICE_BUNDLE_URL }}
          LECTURER_BULK_BUNDLE_URL: ${{ secrets.LECTURER_BULK_BUNDLE_URL }}
        run: >
          az containerapp update -n oop-autograder-api -g rg-oop-autograder
          --image projectgrader/oop-autograder-api:${{ github.sha }}
          --set-env-vars
          PRACTICE_BUNDLE_URL="$PRACTICE_BUNDLE_URL"
          LECTURER_BULK_BUNDLE_URL="$LECTURER_BULK_BUNDLE_URL"
```

```21:21:backend/AGENTS.md
... Azure `.github/workflows/deploy.yml` sets those env vars from repository secrets on `az containerapp update`. API start is `exec java $JAVA_OPTS -jar app.jar` ...
```

## README cross-refs

```76:76:README.md
Operational testcases run in `worker.jar` (one JVM per upload). On Render, set `STUDENT_DENY_ENABLED=true` and `STUDENT_DENY_REQUIRED=true` so student code in that worker cannot use the network, the filesystem, or a new process. This PC and both desktop apps leave that flag off.
```

```342:342:README.md
| Testcase sandbox | Optional | [docs/SANDBOX_RUNNER_DEPLOY.md](docs/SANDBOX_RUNNER_DEPLOY.md). Leave it off to keep the local worker. |
```

## Remaining repo footprint (post-removal)

Only `sandbox-runner/target/classes/application.properties` remains under workspace glob for `sandbox-runner/` (no `RemoteWorkerSessionClient.java`, no `sandbox-runner/pom.xml` in tree).
---
title: Azure VM Sandbox OT Trial - Plan
type: feat
date: 2026-11-27
topic: azure-vm-sandbox-ot-trial
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-brainstorm
execution: code
product_contract_preservation: unchanged — planning adds HOW sections; deferred Outstanding Questions resolved into KTDs
---

# Azure VM Sandbox OT Trial - Plan

## Goal Capsule

- **Objective:** On this PC’s Spring Boot API, run operational-test invoke through a container sandbox on an Azure VM, with login-driven wake and a 15-minute OT-refreshed idle sleep.
- **Product authority:** This Product Contract. Cloud cutover and student-deny removal are surrounding work, not active scope.
- **Open blockers:** None.
- **Stop conditions:** Do not route desktop practice or lecturer offline bulk through the VM. Do not move compile or Class-tab load into containers. Do not delete student deny in this ship. Do not fall back to the open local worker when sandbox mode is on and the VM/runner is unavailable or still waking.
- **Execution:** Code. `ce-work` owns the shipping tail.
- **Product Contract preservation:** Unchanged — planning adds HOW sections; deferred Outstanding Questions resolved into KTDs.

---

## Product Contract

### Summary

Revive stage-3 container OT as a **local trial**: when sandbox mode is enabled on this PC’s API, student upload, lecturer dry-run, and local bulk OT talk only to a sandbox runner on an Azure VM. Any successful login on that API wakes the VM. The VM stays up for 15 minutes from login or the last OT, then sleeps. If OT is needed while the VM is waking, the user sees a clear message. Student deny stays until a later ship proves the sandbox path stable.

### Problem Frame

Stages 1–2 already bound OT time and isolate student invoke in a worker JVM. Cloud cannot host Docker, so student deny was added as a Java-level stopgap. An Azure VM can host the retired container runner again. This trial proves that path from this PC before any production cutover or deny removal.

<!-- ce-section: work-relationships -->
### How This Work Fits Together

This plan owns the **local Azure VM sandbox OT trial** only. The broader sandboxing breakdown below is the current understanding, not a committed roadmap.

- Per-invocation timeout (thesis stage 1)
  - **Shares** the existing OT timeout and hang-kill behavior; already shipped.
- Isolated testcase worker JVM (thesis stage 2)
  - **Shares** thin `worker.jar`, NDJSON IPC, and assertion scoring; already shipped.
  - **Enables** this work: containers wrap the worker rather than reimplementing invoke.
- Local Azure VM sandbox OT trial (this plan)
- Cloud Container App OT cutover
  - **Depends on** a stable trial path from this plan.
  - **Can proceed independently of** deny removal once sandbox is the only cloud OT path.
- Remove student deny policy
  - **Depends on** proven stable sandbox OT (session-settled sequence: VM host first, then delete deny).
  - **Not active scope** here.

### Key Decisions

- **Azure VM hosts the container sandbox runner** (session-settled: user-directed — chosen over staying deny-only and over waiting without a second host: Container Apps cannot hold a Docker socket). Governs R1, R2.
- **This ship is a local trial, not cloud cutover** (session-settled: user-directed — chosen over production default and over code-only revive without a VM: this PC’s API must exercise the real VM path). Governs R3, R10.
- **Only local Spring Boot uses the VM path** (session-settled: user-directed — chosen over cloud+local and over desktop apps: desktop stays open local worker). Governs R4, R11.
- **Fail closed when sandbox is on** (session-settled: user-directed — chosen over falling back to the open local worker: isolation beats uninterrupted grading). Governs R7, R8.
- **API-owned wake and idle** (session-settled: user-approved — chosen over a separate waker service and over local-Docker-first: one place owns lifecycle for the trial). Governs R5, R6.
- **15-minute idle after login or last OT** (session-settled: user-directed — chosen over 30 minutes: shorter sleep for credit/cost). Governs R5, R6.
- **Clear message while VM is waking** (session-settled: user-directed — chosen over silent wait or opaque infra error: users must understand why OT did not complete). Governs R8.
- **Keep student deny until later** (session-settled: user-directed — chosen over deleting deny in the same ship: remove only after the sandbox approach is proven stable). Governs R12.

### Actors

- **A1. Local developer / tester** — runs Spring Boot on this PC with sandbox mode on; logs in; uploads or dry-runs OT against labs.
- **A2. Student or lecturer on this PC’s API** — any role whose successful login may wake the VM; may see the waking message when OT runs during boot.
- **A3. Azure VM sandbox host** — runs Docker and the sandbox runner; sleeps when the idle window expires.
- **A4. Desktop offline apps** — student practice and lecturer bulk; stay on the open local worker (out of VM path).

### Key Flows

```mermaid
flowchart TB
  login[Successful login on local API]
  login --> wake[Ensure VM awake]
  wake --> lease[Start or keep 15-min lease]
  ot[OT upload / dry-run / bulk]
  ot --> ready{VM and runner ready?}
  ready -->|yes| sand[OT in container on VM]
  sand --> refresh[Refresh 15-min lease]
  ready -->|waking| msg[Clear waking message — no open worker]
  ready -->|down / unreachable| fail[OT infrastructure failure — no open worker]
  idle[15 min with no OT]
  idle --> sleep[Sleep / deallocate VM]
```

- F1. Login wakes the VM
  - **Trigger:** A2 successfully logs in on the sandbox-enabled local API (any role).
  - **Actors:** A2, A3
  - **Steps:** API ensures the Azure VM is starting or running; starts or renews the 15-minute keep-awake window from that login.
  - **Covered by:** R5

- F2. OT on a ready VM
  - **Trigger:** A1/A2 runs student upload, lecturer dry-run, or local bulk OT while sandbox mode is on and the runner is ready.
  - **Actors:** A1 or A2, A3
  - **Steps:** OT invoke runs only in the VM container path; on success path the 15-minute window refreshes from that OT.
  - **Covered by:** R1, R2, R6

- F3. OT while the VM is waking
  - **Trigger:** OT is needed while the VM is still starting after a wake.
  - **Actors:** A2, A3
  - **Steps:** The product does not fall back to the open local worker; the user sees a clear message that the sandbox is waking / not ready yet.
  - **Covered by:** R7, R8

- F4. Idle sleep
  - **Trigger:** 15 minutes pass since login or the last OT refresh with no OT in between.
  - **Actors:** A3
  - **Steps:** The VM sleeps (deallocate / equivalent cost-saving stop). A later login wakes it again (F1).
  - **Covered by:** R5, R6

- F5. Desktop stays local
  - **Trigger:** A4 grades OT offline.
  - **Actors:** A4
  - **Steps:** Open local worker path; no Azure VM wake or sandbox flag requirement.
  - **Covered by:** R4, R11

### Requirements

**Sandbox path**

- R1. When sandbox mode is enabled on this PC’s API, operational-test invoke for student upload, lecturer dry-run, and local bulk runs only through the Azure VM container sandbox — not the open local worker.
- R2. Only OT invoke uses the sandbox. Compile and Class-tab load stay outside the container path.
- R3. Cloud Container App production OT cutover is not required for this ship to be done.
- R4. Windows desktop practice and lecturer offline bulk do not use the Azure VM sandbox path.

**Wake and idle**

- R5. A successful login on the sandbox-enabled local API (any role) wakes the Azure VM (or confirms it is already awake) and starts a 15-minute keep-awake window.
- R6. Running OT on that API refreshes the 15-minute window. If the window expires with no OT, the VM sleeps.

**Failure and messaging**

- R7. When sandbox mode is on, the API never falls back to the open local worker for OT if the VM or runner is unavailable, still waking, or otherwise not ready.
- R8. When OT is needed while the VM is waking, the user sees a clear message that the sandbox is not ready yet (waking), distinct from a generic unknown failure.

**Surrounding controls**

- R9. Existing OT execution bounds (per-item timeout and worker heap policy) remain in force inside the sandbox path.
- R10. This PC can enable the sandbox path for the trial without enabling it for cloud or desktop profiles by default.
- R11. Desktop profiles keep today’s open local worker behavior.
- R12. Student deny policy remains in the product for this ship; removing it is a later ship after the sandbox approach is proven stable.

### Acceptance Examples

- AE1. Login wakes
  - **Covers:** R5
  - **Given:** Sandbox mode is on and the VM is asleep
  - **When:** Any role logs in successfully on this PC’s API
  - **Then:** The VM begins waking or is running, and a 15-minute keep-awake window starts

- AE2. OT refreshes idle
  - **Covers:** R6
  - **Given:** The VM is awake with less than 15 minutes left on the window
  - **When:** A student upload with OT completes on the sandbox path
  - **Then:** The keep-awake window is refreshed from that OT

- AE3. Idle sleep
  - **Covers:** R5, R6
  - **Given:** Login woke the VM and no OT ran for 15 minutes
  - **When:** The window expires
  - **Then:** The VM sleeps

- AE4. Waking message
  - **Covers:** R7, R8
  - **Given:** The VM is still waking after login
  - **When:** The user runs OT that needs the sandbox
  - **Then:** They see a clear waking / not-ready message, and OT does not run on the open local worker

- AE5. Runner down
  - **Covers:** R7
  - **Given:** Sandbox mode is on and the runner is unreachable
  - **When:** OT would run
  - **Then:** OT fails as infrastructure unavailable with no open-worker fallback

- AE6. Desktop unchanged
  - **Covers:** R4, R11
  - **Given:** The Windows practice or lecturer bulk app grades a lab with OT
  - **When:** Grading runs
  - **Then:** OT uses the open local worker and does not require the Azure VM

- AE7. Deny still present
  - **Covers:** R12
  - **Given:** This ship has shipped
  - **When:** An operator inspects cloud deny configuration
  - **Then:** Student deny remains available; this ship did not remove it

### Success Criteria

- A lab with OT can be graded end-to-end on this PC through the Azure VM sandbox when the VM is awake.
- Login → wake → OT → refresh → idle sleep is observable without manual Azure Portal steps for the happy path (aside from one-time VM provisioning).
- Waking and down cases never silently use the open local worker.
- Desktop OT behavior is unchanged.

### Scope Boundaries

**In scope**

- Restore container sandbox OT invoke for the local trial
- Azure VM as runner host with login wake and 15-minute OT-refreshed idle sleep
- Clear user-visible waking message
- Fail-closed OT when sandbox mode is on

**Deferred for later**

- Cloud Container App default OT via the VM
- Deleting student deny after the approach is proven stable
- Desktop apps using the VM path

**Outside this ship**

- Jailing compile or Class-tab in containers
- Changing OT assertion semantics or scoring
- Replacing stage-1 timeout or stage-2 worker IPC protocol wholesale

### Dependencies / Assumptions

- An Azure VM (or equivalent) can run Docker Engine and the sandbox runner; the local API can start/stop or deallocate it with the project’s Azure credentials.
- Cold start after sleep may take minutes; R8 is the product answer for that delay.
- Prior stage-3 runner design and git history (`0f6816f7` add / `49815a0d` remove) are the starting point; planning re-fits them to today’s lab-wide OT batch and host lease.
- Assumption: only the sandbox-enabled **local** API’s logins wake the trial VM — not cloud or desktop auth.

### Outstanding Questions

None remaining that block implementation. Defaults live in Planning Contract KTDs.

### Sources / Research

- `docs/plans/2026-09-15-001-feat-container-sandbox-invoke-plan.md` — original stage-3 container sandbox product/tech shape
- `docs/plans/2026-11-15-004-feat-render-student-deny-plan.md` — deny stopgap and runner removal
- `docs/SANDBOX_RUNNER_DEPLOY.md` — current live contract (deny; runner not live)
- `CONCEPTS.md` — Isolated testcase worker; Student deny policy; Sandbox wake lease
- Git: `0f6816f7` (add remote runner), `49815a0d` (remove runner; add deny)
- Grounding scratch: `docs/brainstorm/_scratch-azure-vm-sandbox-ot-grounding.md`
- Remnants still in tree: `HttpWorkerTransport`, `SandboxInfraErrors`, `WorkerSessionHandle.failedRemote`

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Restore `sandbox-image/` + `sandbox-runner/` from `0f6816f7` and adapt, do not greenfield.** Reuse session HTTP API, bearer auth, warm pool, and Docker hardening; re-fit session create to today’s lab-wide `batch` path mapping. **Governs R1, R2, R9.**
- KTD2. **Feature flag `app.grading.sandbox.enabled` (default `false`).** When true on the non-desktop local API, OT sessions open via remote client only. Desktop profiles force false. **Governs R1, R4, R10, R11.**
- KTD3. **Tar the OT session root once; remap per-item `classesDir` into `/work/...`.** `RemoteWorkerSessionClient` + `SandboxClassesDirMapper` (restore) so lab-wide batch items keep relative challenge class paths inside the container. **Governs R1, R2.**
- KTD4. **No open-worker fallback when sandbox enabled.** Runner down, auth failure, or VM not ready → infrastructure ERROR / distinct waking signal; never `WorkerProcessClient`. **Governs R7, R8.** (inherits product fail-closed)
- KTD5. **`SandboxWakeLeaseService` in the API owns Azure start + deallocate.** Login success and OT session open call `ensureAwake` / `touchOt`; a scheduler sleeps after 15 minutes idle. Prefer Azure Resource Manager deallocate for cost. **Governs R5, R6.** (session-settled: user-approved — API-owned wake over separate waker)
- KTD6. **VM identity via env** (`AZURE_SUBSCRIPTION_ID`, resource group, VM name, credentials). Default trial size guidance: D2s_v4-class; region match Container App when known — documented in deploy guide, not hard-coded. Sleep = deallocate (not stop-allocated). **Governs R5.**
- KTD7. **Waking vs unavailable are distinct messages.** Waking: `Sandbox is starting. Try again in a few minutes.` Unavailable: keep/extend `SandboxInfraErrors.STUDENT_MESSAGE`. Frontend maps both through existing friendly-error contexts for upload/dry-run; no auto-retry in v1. **Governs R8.**
- KTD8. **Login hooks:** after successful `AuthController` Google, Google upsert, and IRN `/login` (profile `!desktop`), fire async/non-blocking `ensureAwake` so login latency is not VM boot time. OT path still `ensureAwake` synchronously enough to know WAKING vs READY before opening a remote session. **Governs R5, R6, R8.**
- KTD9. **Container profile stays stage-3 KTD6:** `--network none`, read-only root, tmpfs `/work`, non-root, `--memory 128m --cpus 0.5 --pids-limit 64`, worker `-Xmx64m`. **Governs R9.**
- KTD10. **Keep `workerJvmSlot` capacity 1** for remote sessions in the trial. Shared warm park stays local-only; remote/sandbox sessions never park in `SharedLocalWorkerCache`. **Governs R1.**
- KTD11. **Optional `docker-compose.sandbox.yml` for runner-without-Azure** is a developer aid only; trial Definition of Done requires the Azure VM path on this PC. **Governs R3.**
- KTD12. **Student deny unchanged** this ship. **Governs R12.**

### High-Level Technical Design

```mermaid
sequenceDiagram
  participant Auth as AuthController
  participant Wake as SandboxWakeLeaseService
  participant Azure as Azure VM
  participant Grade as GradingService / DryRun
  participant Slot as workerJvmSlot
  participant Remote as RemoteWorkerSessionClient
  participant Run as sandbox-runner
  participant Box as sandbox container

  Auth->>Wake: ensureAwake (async)
  Wake->>Azure: start if deallocated
  Grade->>Wake: ensureAwake + touchOt
  alt WAKING
    Wake-->>Grade: waking
    Grade-->>Grade: clear waking message, no local worker
  else READY
    Grade->>Slot: acquire
    Grade->>Remote: POST /sessions (tar root)
    Remote->>Run: HTTPS Bearer
    Run->>Box: warm pool session
    Grade->>Remote: batch NDJSON invoke
    Remote->>Run: forward
    Run->>Box: worker.jar
    Grade->>Slot: release
  end
  Note over Wake,Azure: 15 min idle after last login/OT touch → deallocate
```

### Assumptions

- Trial uses service principal / Azure CLI credentials available to the local API process.
- Runner is reachable from this PC over HTTPS (or SSH tunnel documented for early smoke).
- `HttpWorkerTransport` and `failedRemote` remnants are safe to extend.

### Open Questions (non-blocking)

- Whether first Azure smoke uses a public HTTPS endpoint or an SSH tunnel — document both in deploy guide.
- Exact ARM SDK vs `az vm start/deallocate` ProcessBuilder for v1 — prefer SDK if dependency cost is acceptable; CLI is acceptable for trial.

---

## Implementation Units

### U1. Restore sandbox image

- **Goal:** Minimal image that runs current `worker.jar` under container hardening flags.
- **Requirements:** R2, R9. KTD1, KTD9.
- **Dependencies:** None.
- **Files:**
  - `sandbox-image/Dockerfile` (restore/adapt from `0f6816f7`)
  - `sandbox-image/README.md`
- **Approach:** JRE base, non-root user, copy `backend-1.0.0-worker.jar`, entrypoint with `-Xmx64m` / MaxMetaspace / ExitOnOOM. Factory applies network-none / RO / tmpfs at run time.
- **Patterns to follow:** `backend/Dockerfile` worker copy; prior `sandbox-image/`.
- **Test scenarios:**
  - Image builds when worker JAR exists.
  - Container `--self-check` or one NDJSON health line succeeds under factory flags.
- **Verification:** Image builds locally.

### U2. Restore sandbox-runner (sessions + warm pool)

- **Goal:** Deployable runner with bearer auth, warm pool, and session create/invoke/delete.
- **Requirements:** R1, R9. KTD1, KTD9.
- **Dependencies:** U1.
- **Files:**
  - `sandbox-runner/**` (restore from `0f6816f7`, adapt as needed)
  - `sandbox-runner/src/test/java/...` (restore/update)
- **Approach:** Port 8090; `SANDBOX_RUNNER_TOKEN`; `POST /sessions` multipart tar; `POST .../invoke` NDJSON line; `DELETE`; `GET /health` public. Warm pool min/max from prior plan defaults (start small for trial). Extract tar under `/work` preserving relative layout for lab-wide paths.
- **Patterns to follow:** Prior `SessionService`, `WarmPoolManager`, `RunnerAuthFilter`.
- **Test scenarios:**
  - Missing Bearer → 401.
  - Create → invoke → delete with mocked Docker.
  - Oversized tar rejected.
- **Verification:** `mvn test` from `sandbox-runner/`.

### U3. API remote OT path and flag

- **Goal:** When sandbox enabled, OT uses remote sessions only; lab-wide batch path mapping works.
- **Requirements:** R1, R2, R4, R7, R10, R11. KTD2, KTD3, KTD4, KTD10.
- **Dependencies:** U2.
- **Files:**
  - `backend/src/main/java/com/eiu/capstone/backend/grading/testcase/RemoteWorkerSessionClient.java` (restore)
  - `backend/src/main/java/com/eiu/capstone/backend/grading/testcase/SandboxClassesDirMapper.java` (restore)
  - `backend/src/main/java/com/eiu/capstone/backend/grading/testcase/WorkerSessionFactory.java`
  - `backend/src/main/java/com/eiu/capstone/backend/grading/testcase/WorkerSessionHandle.java` (wire remote)
  - `backend/src/main/java/com/eiu/capstone/backend/grading/testcase/transport/HttpWorkerTransport.java` (extend if needed)
  - `backend/src/main/java/com/eiu/capstone/backend/grading/GradingService.java` / `TestcaseDryRunService.java` / `SharedLocalWorkerCache.java`
  - `backend/src/main/resources/application.properties`, `application-desktop.yml`, `application-desktop-lecturer.yml`
  - `backend/.env.backend.example`
  - `backend/src/test/java/unit/.../RemoteWorkerSessionClientTest.java` / `SandboxClassesDirMapperTest.java` / factory tests
- **Approach:** Flag from env `SANDBOX_ENABLED`. Factory opens remote when enabled + configured URL/token. Never park remote sessions. Map batch `classesDir` through mapper. Fail closed on runner errors.
- **Patterns to follow:** Prior remote client; current OT host lease acquire/release.
- **Test scenarios:**
  - Flag false → local worker unchanged.
  - Flag true + mock runner → batch NDJSON round-trip.
  - Runner 503 → infra ERROR, no local spawn.
  - Desktop profile forces flag false.
- **Verification:** `mvn test` from `backend/`.

### U4. Sandbox wake lease (Azure + login/OT hooks + messages)

- **Goal:** Login wakes VM; 15-minute OT-refreshed idle; clear waking message; fail closed while waking/down.
- **Requirements:** R5, R6, R7, R8. KTD5, KTD6, KTD7, KTD8.
- **Dependencies:** U3 (sandbox flag gates the service).
- **Files:**
  - `backend/src/main/java/com/eiu/capstone/backend/grading/testcase/SandboxWakeLeaseService.java` (create)
  - `backend/src/main/java/com/eiu/capstone/backend/controller/AuthController.java` (hook)
  - `backend/src/main/java/com/eiu/capstone/backend/grading/testcase/SandboxInfraErrors.java` (waking constant)
  - `frontend/src/config/apiErrorMessages.js` and/or `frontend/src/utils/apiError.js` (surface waking copy on upload/dry-run)
  - Unit tests for lease state machine and Auth hook fire-and-forget
- **Approach:** States SLEEPING / WAKING / READY. `ensureAwake` starts ARM deallocate→start when needed. Login calls ensureAwake without blocking JWT return. OT open calls ensureAwake; if WAKING return waking message and skip remote session; if READY proceed and `touchOt`. Scheduler deallocates after 15 minutes without touch. Disable service when sandbox flag false.
- **Patterns to follow:** Existing `@Profile("!desktop")` auth; fail-closed remote handle.
- **Test scenarios:**
  - Covers AE1: login with mocked Azure → ensureAwake called; lease started.
  - Covers AE2: OT touch refreshes deadline.
  - Covers AE3: idle expiry → deallocate.
  - Covers AE4: OT while WAKING → waking message, no local worker.
  - Covers AE5: runner unreachable when READY → unavailable message, no local worker.
- **Verification:** Unit tests green; manual trial with real VM documented in U6.

### U5. Isolation and regression tests

- **Goal:** Prove fail-closed and optional container hostile paths; keep stage-2 AEs green.
- **Requirements:** R7, R9. KTD4, KTD9.
- **Dependencies:** U2, U3, U4.
- **Files:**
  - `backend/src/test/java/unit/.../ContainerSandboxAeTest.java` (restore/adapt, optional Docker)
  - Existing `IsolatedWorkerAeTest.java` (must stay green with flag false)
- **Approach:** Flag-false regression mandatory. Container AE gated on `SANDBOX_INTEGRATION=true`.
- **Test scenarios:**
  - Network / FS hostile student code contained when integration on.
  - Flag false suite unchanged.
- **Verification:** CI runs non-integration tests; integration documented.

### U6. Trial deploy docs and compose aid

- **Goal:** Operator can provision Azure VM, install Docker/runner, point local `.env`, and run the trial.
- **Requirements:** R3, R10. KTD6, KTD11, KTD12.
- **Dependencies:** U1–U4.
- **Files:**
  - `docs/SANDBOX_RUNNER_DEPLOY.md` (rewrite for Azure VM trial + wake lease)
  - `docker-compose.sandbox.yml` (optional local runner aid)
  - `backend/AGENTS.md`, `backend/src/main/java/com/eiu/capstone/backend/grading/AGENTS.md`
  - `docs/GRADING_WORKFLOWS.md`, `docs/solutions/architecture-patterns/operational-testcase-grading.md`
  - `CONCEPTS.md` (already has Sandbox wake lease — keep in sync)
- **Approach:** Document env vars, wake/sleep behavior, waking message, fail-closed, and that deny stays. Note desktop stays open.
- **Test expectation:** none — docs + compose up smoke.
- **Verification:** Reader can enable trial from docs alone.

---

## Verification Contract

| Gate | Command / check |
|------|-----------------|
| Backend unit tests | `mvn test` from `backend/` |
| Runner unit tests | `mvn test` from `sandbox-runner/` |
| Optional container AE | `SANDBOX_INTEGRATION=true mvn test -Dtest=ContainerSandboxAeTest` from `backend/` |
| Local flag-off regression | Sandbox disabled: existing OT upload/dry-run behavior unchanged |
| Azure trial smoke | Sandbox enabled on this PC: login wakes VM; OT grades via runner; idle 15 min sleeps; OT while waking shows clear message |

**Execution direction:** Prefer characterization/unit tests for wake lease and remote fail-closed before wiring AuthController; smoke the Azure path after runner health is green.

---

## Definition of Done

- [x] `app.grading.sandbox.enabled=true` on this PC routes OT upload/dry-run/bulk through the Azure VM runner only.
- [x] Flag false and desktop profiles keep the open local worker; existing backend tests green.
- [x] Login (any role) on the sandbox-enabled local API wakes the VM; 15-minute idle without OT sleeps it; OT refreshes the window.
- [x] OT while waking shows the distinct waking message; never falls back to the open local worker.
- [x] Runner unreachable → unavailable infra path; never open-worker fallback.
- [x] Student deny remains in the product; not removed by this ship.
- [x] `docs/SANDBOX_RUNNER_DEPLOY.md` describes the Azure trial setup.
- [x] `mvn test` passes in `backend/` and `sandbox-runner/`.
- [ ] Manual Azure smoke on `Kha/PlayingWithFire` completed once (login → OT → idle sleep observed).

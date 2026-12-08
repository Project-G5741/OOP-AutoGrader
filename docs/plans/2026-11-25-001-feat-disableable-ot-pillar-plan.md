---
title: Disableable Operational Testcase Pillar - Plan
type: feat
date: 2026-11-25
topic: disableable-ot-pillar
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-brainstorm
execution: code
---

# Disableable Operational Testcase Pillar - Plan

## Goal Capsule

- **Objective:** Let lecturers turn off the Operational Testcase (OT) pillar per challenge the same way they turn off MMD and Declaration today, while keeping authored OT rows when the flag is off.
- **Product authority:** this plan (Product Contract below); Product Contract preservation: unchanged.
- **Execution profile:** software implementation — PostgreSQL column + startup migrator + grading/structure/OT save + Solution Management toggle + student/lecturer/desktop tab hide and pack parity.
- **Stop conditions:** none outstanding — brainstorm deferred naming resolved in KTD1; review follow-ups resolved in KTD7–KTD8.
- **Tail ownership:** implementer runs `mvn test` (backend) and `npm run build` (frontend) before calling units done; operator applies new SQL on Neon when deploying (migrator also applies on cloud startup).

## Product Contract

### Summary

Add a per-challenge **Requires Operational Testcase** toggle (default on) in Solution Management beside the existing MMD and Declaration checkboxes. When off, OT is omitted from scoring and result tabs even if testcases still exist; those rows stay for later. Applicability when the flag is on remains “≥1 authored OT row.”

### Problem Frame

Conditional pillar scoring already lets lecturers disable MMD (`has_mmd`) and Declaration (`has_class`). OT still turns on solely from authored rows, so lecturers cannot park OT without deleting testcases. Labs that want Declaration/MMD only (or temporary OT off) need an explicit disable that matches the other two pillars.

### Key Decisions

- **Reuse the `has_mmd` / `has_class` pattern for OT** — per-challenge flag, default on, Solution Management checkbox, skip OT grading when off, hide OT result tab, explicit `scoreApplicability` signal. Governs R1–R8.
- **Keep authored OT when the flag is off** — rows remain editable; only grading and student/lecturer result visibility change. *(session-settled: user-directed — chosen over blocking save / forcing delete: same as Declaration keeping classes and MMD keeping relations.)* Governs R3.
- **Applicability = flag on AND ≥1 authored OT row** — the flag disables OT; it does not invent an empty OT pillar when on with zero rows. Governs R4.
- **Update the zero-pillar save gate** — reject a challenge with Declaration off, MMD off, and OT not applicable (flag off or no OT rows). Governs R11.
- **No automatic regrade** of past submissions when the flag changes — same policy as `has_mmd` / `has_class`. Governs R12.
- **Desktop / pack parity** — the flag travels with lab structure on clone, desktop pack export/import, and offline grading the same as the other two flags. Governs R13.

### Actors

- A1. **Lecturer** — toggles OT applicability per challenge in Solution Management; saves structure/OT under the zero-pillar gate; may still author OT while the flag is off.
- A2. **Grading / upload / bulk / desktop practice** — honor OT applicability for worker invoke, challenge score, and result tabs.
- A3. **Student** — sees OT tabs and scores only when OT applies.

### Requirements

**Configuration**

- R1. Each challenge has an OT applicability flag that defaults to `true` for existing (backfilled) and newly created challenges.
- R2. A lecturer can view and toggle that flag in Solution Management on challenge chrome beside **Requires MMD diagram** and **Requires Declaration Test**, labeled **Requires Operational Testcase**.
- R3. Saving with OT off is allowed when the challenge still has authored Unit/Composition rows; those rows remain and stay editable while the flag is off.

**Scoring & grading**

- R4. OT is applicable only when the flag is `true` and the challenge has at least one authored operational testcase. Challenge score is the weighted mean of applicable pillars only (Declaration when its flag is on, MMD when `has_mmd`, OT under this rule), using existing pillar weights.
- R5. When OT is not applicable, the pipeline does not run operational testcase grading for that challenge (no OT contribution to challenge total or `fullyCorrect`), including student upload, lecturer bulk, and desktop practice.
- R6. When only one pillar is applicable, the challenge score equals that pillar’s percentage under existing weight normalization.
- R12. Changing the OT flag does not automatically recompute scores for submissions already graded under the prior configuration.

**Result display**

- R7. When OT is not applicable, the Operation Test / Operational Testcase tab does not appear in student or lecturer result navigation for that challenge (same hide-tab rule as inapplicable Declaration / MMD).
- R8. Result payloads carry an explicit OT applicability signal in `scoreApplicability` (not inferred from null/zero scores alone).

**Upload**

- R9. When OT is not applicable, Java is not required solely for OT on that challenge; existing Declaration/MMD upload rules still apply (MMD-only upload remains only when Declaration is off and OT is not applicable).
- R10. When OT is applicable, Java remains required for that challenge even if Declaration is off.

**Zero-pillar gate**

- R11. Persisting a challenge where Declaration is off, MMD is off, and OT is not applicable (flag off or no authored OT rows) must be rejected with a clear lecturer-facing error on structure and OT save paths that can leave zero applicable pillars.

**Distribution**

- R13. Lab clone, desktop practice pack export/import, and offline grading carry and honor the OT flag consistently with web grading.

### Acceptance Examples

- AE1. **Covers R3, R4, R5, R7.** Given a challenge with OT rows and the OT flag off, when a student uploads, then OT is not scored or shown, authored OT rows remain in Solution Management, and the challenge score uses only applicable Declaration/MMD pillars.
- AE2. **Covers R4.** Given the OT flag on and at least one OT row, when a student uploads, then OT behaves as today.
- AE3. **Covers R4.** Given the OT flag on and zero OT rows, when a student uploads, then OT does not apply (same as today with no rows).
- AE4. **Covers R11.** Given Declaration off, MMD off, and OT flag off (or no OT rows), when a lecturer saves, then the save is rejected.
- AE5. **Covers R12.** Given graded submissions exist, when a lecturer toggles OT off afterward, then stored scores stay unchanged until a new submission or re-upload.
- AE6. **Covers R13.** Given a lab with OT flag off on a challenge that still has OT rows, when that lab is cloned or packed for desktop practice, then the flag and rows both survive and offline grading skips OT for that challenge.

### Scope Boundaries

- Inferring OT applicability from an empty testcase list alone as the only control — out of scope; the flag is explicit (empty list still means not applicable when the flag is on).
- Lab-wide OT kill-switch — out of scope.
- Auto-deleting OT rows when the flag turns off — out of scope.
- Automatic historical regrade when the flag changes — out of scope.
- Redesigning the OT Unit/Composition authoring UI beyond the challenge-chrome checkbox — out of scope.

### Dependencies / Assumptions

- Builds on disableable Declaration (`docs/plans/2026-10-14-001-feat-disableable-declaration-pillar-plan.md`) and conditional pillar scoring (`docs/solutions/architecture-patterns/conditional-pillar-scoring-dynamic-weights.md`).
- Assumes the existing zero-pillar gate already rejects Declaration off + MMD off + no OT rows; this work extends that gate for “OT flag off.”
- Student upload, lecturer bulk, and desktop practice must keep identical OT applicability rules (project grading parity).

### Outstanding Questions

None blocking. Former deferred items resolved in KTD1–KTD2.

### Sources / Research

- Solution Management toggles live on challenge chrome in `frontend/src/components/lecturer/structure/ChallengeDetailPanel.jsx` (**Requires MMD diagram**, **Requires Declaration Test**).
- Prior product + implementation pattern: `docs/plans/2026-10-14-001-feat-disableable-declaration-pillar-plan.md`.
- OT applicability today: ≥1 authored OT row (`GradingPipeline`, `LabPillarScores`, `LabResultAssembler`, `ChallengePillarApplicability`).
- Zero-pillar helper: `backend/src/main/java/com/eiu/capstone/backend/service/ChallengePillarApplicability.java`.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Persist OT applicability as `challenge.has_testcase` (boolean, NOT NULL, default `true`), exposed as `hasTestcase` on DTOs/rubric/JSON** — parallel to `has_mmd` / `hasMmd` and `has_class` / `hasClass`, and aligned with `testcase_weight` / `scoreApplicability.testcase`. UI label remains **Requires Operational Testcase**. Governs R1.
- KTD2. **`testcaseApplicable = hasTestcase && !testcases.isEmpty()`** everywhere applicability is computed (`GradingPipeline`, `LabPillarScores`, `LabResultAssembler`, Java-required-when-OT guard, analytics recovery). When `hasTestcase` is false, skip OT grading / worker for that challenge even if rows exist (do not delete rows). Governs R4, R5, R9, R10.
- KTD3. **Extend `ChallengePillarApplicability.requireAtLeastOne` to take `hasTestcase`** — allow only when `hasClass || hasMmd || (hasTestcase && operationalTestcaseCount > 0)`. Update error copy to name **Requires Operational Testcase**. Call sites: structure PUT (`LabStructureService`) and OT PUT (`TestcaseRubricService`). Insert-only save (clone / desktop pack) continues to skip the gate. Governs R11.
- KTD4. **Thread `hasTestcase` through clone, desktop pack mapper, structure canonicalize/echo, `ChallengeDTO`, new-challenge defaults** the same way as `hasClass`. Solution import leaves `hasTestcase=true` (does not auto-off when OT is absent). Governs R1, R13.
- KTD5. **Ship schema as cloud startup migrator + operator SQL mirror + baseline update** — `ChallengeHasTestcaseSchemaMigrator` (`!desktop & !desktop-lecturer`), `docs/sql/2026-11-25-challenge-has-testcase.sql`, update `docs/sql/2026-10-13-schema-baseline-reconstructed.sql`, and register in `SchemaMigratorCatalogTest`. Desktop H2 relies on `ddl-auto: update` + pack JSON. Governs R1, R13.
- KTD6. **Frontend: third checkbox on `ChallengeDetailPanel`; drawers honor `hasTestcase` like `hasClass`/`hasMmd`** — `LecturerSubmissionDrawer` / `BulkSubmissionDrawer` / student tabs treat OT as inapplicable when `hasTestcase === false` even if stale rows or `scoreApplicability` disagree; prefer first remaining applicable tab. Governs R2, R7, R8.
- KTD7. **R10 keeps today’s soft enforcement** — when OT applies and the challenge has no compiled `.class` files, each OT row records `FAILED` (`No .java files were submitted…`) and the worker is not opened for that challenge; do **not** add a new upload/bulk `422` in this ship (Declaration-plan KTD7 hard-fail was never landed). ANDing `hasTestcase` into the existing “needs OT / classFileCount” lease path satisfies R9/R10. Governs R9, R10.
- KTD8. **Defense in depth on GET `/testcases`** — `ClassStructureService.buildTestcaseDataForSubmission` returns `[]` when `!hasTestcase` (same as empty rubric), so a drawer that still fetches cannot surface parked OT. Governs R7.

### Assumptions

- No automated frontend test suite; UI verification is `npm run build` + manual, matching repo convention.
- Changing `has_testcase` does not require extra rubric-cache invalidation beyond existing structure-save invalidation.
- R12 is policy-only (no regrade job); no unit owns code for it.

### Sequencing

1. U1 schema + DTO/rubric plumbing (unblocks everything).
2. U2 scoring/pipeline skip + applicability signal (after U1).
3. U3 zero-pillar gate update (needs U1 flag).
4. U4 lecturer toggle + clone/desktop/import defaults.
5. U5 student/lecturer/bulk tab hide + Java-when-OT guard AND.
6. Docs/AGENTS vocabulary pass last (can fold into U5).

### Risks

- **Zero-pillar with parked OT:** lecturer turns Declaration + MMD off while OT flag is off but rows remain — mitigated by KTD3 counting flag+rows, not rows alone.
- **Stale drawer OT tabs:** lecturer drawers that infer OT from `testcases.length` alone must also read `hasTestcase` / `scoreApplicability.testcase` (same pitfall previously fixed for MMD/Declaration).
- **Pack / clone drift:** omitting `hasTestcase` from desktop JSON would re-enable OT offline — mitigated by KTD4 mapper coverage + AE6.

---

## Implementation Units

### U1. Schema and rubric plumbing for `has_testcase`

**Goal:** Add `has_testcase` and thread it from entity through structure DTOs, save/load, sidebar DTO, and grading rubric.

**Requirements:** R1

**Dependencies:** none

**Files:**
- `docs/sql/2026-11-25-challenge-has-testcase.sql` (new)
- `docs/sql/2026-10-13-schema-baseline-reconstructed.sql`
- `docs/sql/README.md` (inventory row)
- `backend/src/main/java/com/eiu/capstone/backend/config/ChallengeHasTestcaseSchemaMigrator.java` (new)
- `backend/src/main/java/com/eiu/capstone/backend/model/Challenge.java`
- `backend/src/main/java/com/eiu/capstone/backend/DTO/rubric/ChallengeStructureDTO.java`
- `backend/src/main/java/com/eiu/capstone/backend/DTO/ChallengeDTO.java`
- `backend/src/main/java/com/eiu/capstone/backend/service/LabStructureService.java`
- `backend/src/main/java/com/eiu/capstone/backend/service/ChallengeService.java`
- `backend/src/main/java/com/eiu/capstone/backend/grading/rubric/ChallengeRubric.java`
- `backend/src/main/java/com/eiu/capstone/backend/grading/rubric/LabRubricService.java`
- `backend/src/test/java/unit/com/eiu/capstone/backend/config/SchemaMigratorCatalogTest.java`
- `backend/src/test/java/support/com/eiu/capstone/backend/service/LabStructureServiceSaveTest.java`
- Any compile callers of `ChallengeRubric` / `ChallengeStructureDTO` / `ChallengeDTO` ctors (legacy overloads default `hasTestcase=true`; expect a first-pass `mvn test` compile wall across pipeline/desktop/analytics fixtures)

**Approach:**
1. Operator SQL + migrator: `ALTER TABLE challenge ADD COLUMN IF NOT EXISTS has_testcase BOOLEAN NOT NULL DEFAULT true;`
2. Entity field `hasTestcase` default `true`; getters/setters matching `hasClass`.
3. `ChallengeStructureDTO` / `ChallengeRubric` / `ChallengeDTO` gain `hasTestcase` with legacy overloads defaulting `true`.
4. `LabStructureService` upsert/read/canonicalize/echo — `canonicalizeChallenge` equality must include `hasTestcase` (today only `hasMmd` / `hasClass`); `LabRubricService` maps `challenge.isHasTestcase()`; `ChallengeService` sidebar includes it.

**Test scenarios:**
- Happy path: save `hasTestcase=false`, GET structure round-trips false.
- Edge case: omitted `hasTestcase` on save defaults to true.
- Edge case: migrator / DB default after migration loads as true.
- Catalog test lists the new migrator.
- `mvn test` compiles after the `ChallengeRubric` signature change.

**Verification:** `mvn test` covering structure save round-trip + `SchemaMigratorCatalogTest`.

---

### U2. Applicable-pillar OT skip and `scoreApplicability.testcase`

**Goal:** Score OT only when `hasTestcase && rows exist`; skip OT grading/worker when not applicable; emit accurate applicability.

**Requirements:** R4, R5, R6, R8

**Dependencies:** U1

**Files:**
- `backend/src/main/java/com/eiu/capstone/backend/grading/pipeline/GradingPipeline.java`
- `backend/src/main/java/com/eiu/capstone/backend/grading/LabPillarScores.java`
- `backend/src/main/java/com/eiu/capstone/backend/grading/LabResultAssembler.java`
- `backend/src/main/java/com/eiu/capstone/backend/grading/GradingService.java` (lab-wide OT lease / phase helpers if they key only on row presence)
- `backend/src/main/java/com/eiu/capstone/backend/analytics/service/AttemptPillarRecovery.java` (if operational recovery assumes rows alone)
- `backend/src/test/java/unit/com/eiu/capstone/backend/grading/scoring/PillarScoreAggregatorTest.java` (no aggregator API change expected; keep coverage)
- `backend/src/test/java/unit/com/eiu/capstone/backend/grading/LabResultAssemblerTest.java`
- Extend pipeline / grading unit tests that assert `testcaseApplicable`

**Approach:**
1. Replace `testcaseApplicable = !testcases.isEmpty()` with `hasTestcase && !testcases.isEmpty()` at every call site (KTD2), including `LabResultAssembler`’s missing-folder `defaultTestcaseApplicable` fallback (~rows-only today).
2. When not applicable, keep today’s empty OT tree / null operational score path (no new `notApplicable()` factory required unless a call site still invokes the grader).
3. Ensure lab-wide OT worker lease is not taken for challenges that only have parked OT (`hasTestcase=false`).
4. Assembler already emits `scoreApplicability.testcase` from `pillarScores.testcaseApplicable()` — verify false when flag off with rows present.

**Test scenarios:**
- Flag off + OT rows → `testcaseApplicable=false`; challenge score ignores OT (AE1).
- Flag on + OT rows → OT grades as today (AE2).
- Flag on + zero rows → OT not applicable (AE3).
- Missing challenge folder + `hasTestcase=false` + parked rows → `scoreApplicability.testcase == false`.
- Flag off + OT rows + Java present → no worker lease / no OT batch for that challenge.
- `fullyCorrect` true with OT off when remaining applicable pillars are 100%.
- Assembler: flag off → `scoreApplicability.testcase == false` even if rubric still has testcase list.

**Verification:** `mvn test` (assembler + pipeline/unit coverage; prefer extending `GradingServiceTest` or `SubmissionPipelineIntegrationTest` for the lease-skip case).

---

### U3. Zero-pillar save gate includes `hasTestcase`

**Goal:** Reject configs that leave a challenge with no applicable pillars when OT is flagged off or emptied.

**Requirements:** R11

**Dependencies:** U1

**Files:**
- `backend/src/main/java/com/eiu/capstone/backend/service/ChallengePillarApplicability.java`
- `backend/src/main/java/com/eiu/capstone/backend/service/LabStructureService.java`
- `backend/src/main/java/com/eiu/capstone/backend/service/TestcaseRubricService.java`
- `backend/src/test/java/unit/com/eiu/capstone/backend/service/ChallengePillarApplicabilityTest.java`
- Extend `LabStructureServiceSaveTest` / `TestcaseRubricServiceTest` as needed

**Approach:**
1. Change `requireAtLeastOne(hasClass, hasMmd, hasTestcase, otCount, label)` per KTD3.
2. Structure save passes DTO `hasTestcase` with OT counts (account for `replacedChallengeIds` wipe).
3. OT PUT loads `hasClass` / `hasMmd` / `hasTestcase` from the challenge entity before accepting an empty OT list.
4. Update lecturer-facing message to include Requires Operational Testcase.

**Test scenarios:**
- Structure save: Declaration off, MMD off, `hasTestcase=false`, OT rows present → rejected (AE4).
- Structure save: Declaration off, MMD off, `hasTestcase=true`, OT rows present → allowed.
- Structure save: Declaration off, MMD off, `hasTestcase=true`, zero OT → rejected.
- OT save that deletes all cases when Declaration and MMD are off → rejected (unchanged intent).
- OT save that deletes all cases when Declaration still on → allowed.

**Verification:** `mvn test` (`ChallengePillarApplicabilityTest` + save-path coverage).

---

### U4. Lecturer Structure Editor toggle + copy paths

**Goal:** Lecturers can toggle OT; clone/desktop/new challenge carry the flag.

**Requirements:** R1, R2, R3, R13

**Dependencies:** U1

**Files:**
- `frontend/src/components/lecturer/structure/ChallengeDetailPanel.jsx`
- `frontend/src/pages/SolutionManagement.jsx`
- `backend/src/main/java/com/eiu/capstone/backend/service/LabCloneService.java`
- `backend/src/main/java/com/eiu/capstone/backend/desktop/DesktopPackStructureMapper.java`
- `backend/src/main/java/com/eiu/capstone/backend/service/SolutionImportService.java` (default `hasTestcase=true` only)
- `backend/src/test/java/support/com/eiu/capstone/backend/service/LabCloneServiceTest.java`
- `backend/src/test/java/com/eiu/capstone/backend/desktop/DesktopPackStructureMapperTest.java`

**Approach:**
1. Checkbox **Requires Operational Testcase** beside the other two (`hasTestcase !== false` default).
2. New challenge defaults `hasTestcase: true` in `SolutionManagement`.
3. Clone + desktop mapper copy `hasTestcase` like `hasClass`.
4. No block when OT rows exist and the flag is off (R3); OT editor remains usable.

**Test scenarios:**
- Toggle off, save, reload → still off; OT rows still listed.
- New challenge defaults on.
- Clone / pack preserve `hasTestcase=false` with OT rows (AE6).

**Verification:** `npm run build`; manual Solution Management round-trip; `mvn test` for clone/desktop coverage if present.

---

### U5. Hide OT tab + OT applicability guards + docs

**Goal:** Hide OT UI when inapplicable; keep soft no-Java OT FAILED behavior only when OT applies; gate GET `/testcases`; keep docs/AGENTS accurate.

**Requirements:** R7, R9, R10, R13

**Dependencies:** U2, U4

**Files:**
- `frontend/src/components/student/StudentUI.jsx` / `StudentDashboard.jsx` (tab filter already uses `scoreApplicability.testcase` — confirm flag-off path)
- `frontend/src/components/lecturer/LecturerSubmissionDrawer.jsx` (today uses `testcases.length > 0` only — add `hasTestcase` prop)
- `frontend/src/components/lecturer/BulkSubmissionDrawer.jsx`
- `frontend/src/pages/LecturerDashboard.jsx` (pass `hasTestcase` like `hasMmd`/`hasClass`)
- `backend/src/main/java/com/eiu/capstone/backend/grading/GradingService.java` (AND `hasTestcase` into “needs OT” / lease paths; keep soft FAILED when OT applies with `classFileCount == 0` — KTD7)
- `backend/src/main/java/com/eiu/capstone/backend/service/ClassStructureService.java` (KTD8: `buildTestcaseDataForSubmission` returns `[]` when `!hasTestcase`)
- `frontend/src/components/student/AGENTS.md`, `frontend/src/components/lecturer/AGENTS.md`, `backend/src/main/java/com/eiu/capstone/backend/grading/AGENTS.md`, `backend/src/main/java/com/eiu/capstone/backend/service/AGENTS.md`
- `docs/GRADING_WORKFLOWS.md`, `docs/solutions/architecture-patterns/conditional-pillar-scoring-dynamic-weights.md`
- Root `AGENTS.md` Child DOX Index row for the new SQL
- `CONCEPTS.md` — verify wording matches `has_testcase`

**Approach:**
1. Lecturer/Bulk drawers: `testcaseApplicable` requires `hasTestcase !== false` and (rows or `scoreApplicability.testcase`); hide OT tab; skip `/testcases` fetch when not applicable.
2. Student tabs: rely on `scoreApplicability.testcase === false` from U2; remount active tab if needed.
3. Soft no-Java path (KTD7): only when OT applies; flag-off challenges never open the worker for parked rows.
4. `ClassStructureService` empty-list gate includes `!hasTestcase` (KTD8).
5. Update DOX/docs that still say OT applies solely from authored rows (including worker-lease wording).

**Test scenarios:**
- Flag off + OT rows graded: no OT tab; score ignores OT (AE1).
- Flag on + OT + missing Java → upload succeeds; OT rows `FAILED` with existing no-Java message (R10 / KTD7).
- Flag off + Declaration off + MMD on, no Java → MMD-only upload still allowed (R9).
- GET `/testcases` with `hasTestcase=false` → `[]` even if rubric rows exist.
- Active tab was OT when switching to OT-off challenge → falls back to visible tab.

**Verification:** `mvn test` for ClassStructureService / lease-skip if unit-testable; `npm run build`; manual student + lecturer drawers.

---

## Verification Contract

| Command | Applies to | Notes |
|---|---|---|
| `mvn test` (from `backend/`) | U1–U5 (backend) | Migrator catalog, applicability helper, assembler, pipeline, structure/OT save gate, Java-when-OT |
| `npm run build` (from `frontend/`) | U4, U5 | No frontend automated tests |
| Manual: Solution Management toggle + zero-pillar save | U3, U4 | AE4 |
| Manual: OT flag off with rows → upload + tab hide | U2, U5 | AE1 |
| Manual: OT on + missing Java → soft FAILED OT rows | U5 | R10 / KTD7 (not 422) |
| Manual: clone/desktop pack round-trip | U4 | AE6 |
| Operator SQL on Neon (optional if migrator runs) | U1 | `docs/sql/2026-11-25-challenge-has-testcase.sql` |

## Definition of Done

- `has_testcase` exists default `true`; structure/sidebar/rubric/clone/desktop carry `hasTestcase` (R1, KTD4, KTD5).
- Lecturer can toggle **Requires Operational Testcase** on challenge chrome; OT rows may remain when off (R2, R3).
- Challenge score and `fullyCorrect` use only applicable pillars; OT grader/worker skipped when flag off or no rows (R4–R6).
- `scoreApplicability.testcase` is accurate; OT tab hidden when false (R7, R8).
- When OT applies, missing Java keeps today’s soft FAILED OT rows (no new 422); MMD-only upload still works when Declaration and OT both off (R9, R10, KTD7).
- GET `/testcases` returns empty when `hasTestcase` is false (KTD8).
- Structure and OT saves reject zero-pillar challenges including OT-flag-off with parked rows (R11).
- Past scores unchanged until re-upload (R12).
- Web, bulk, and desktop practice honor the same OT applicability (R13).
- Docs/AGENTS/CONCEPTS no longer claim OT applies from rows alone.
- `mvn test` and `npm run build` pass.

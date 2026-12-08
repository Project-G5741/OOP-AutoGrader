# Services

## Purpose

Business logic layer: submission file handling, Java compilation, authentication, and user/lab management.

## Ownership

| Service | Responsibility |
|---|---|
| `SubmissionStorageService` | Upload pipeline: group files by challenge, parallel compile `.java`, return metadata |
| `SubmissionUploadPathService` | Midterm and Final labs: remap flat `IRN_Name/*.java` uploads into `challenge_n` before `processUpload` |
| `MmdPersistenceHook` | Extension point for `.mmd` archival (default `NoOpMmdPersistenceHook`) |
| `JavaCompilerService` | Compile submitted `.java` files to `classes/` via `javax.tools.JavaCompiler` |
| `JwtService` | Create/parse JWTs (session claims: email, name, domain, roles, irn, sv). Also mints mascot-practice JWTs (`typ=mascot_practice`, `aud=desktop-mascot`, `scope=mascot:read`, `jti`, 90-day TTL, no roles/`sv`). Live `jti` requires unused `used_at`; regenerate replaces `jti` |
| `MascotPracticeTokenService` | (`!desktop`) One live practice JWT per student; `issue` remints when missing/expired; regenerate always remints; `isLiveJti` is the filter revocation check |
| `SessionValidityService` | Resolve/bump `user_account.session_version`; filter rejects mismatched or missing accounts |
| `GoogleTokenVerifier` | Validate Google ID tokens; enforce verified email + allowed domain |
| `UserService` | CRUD, bulk create, Google upsert, IRN/password auth, role resolution, soft delete, student suspend/restore |
| `PasswordResetService` | Forgot-password token issuance (15m, single-use) and password reset completion |
| `PasswordResetEmailService` | Sends reset links via `TransactionalEmailSender` (`smtp` locally, `brevo` on Render free tier) |
| `CurrentTermMailService` | (`!desktop`) Lecturer compose mail to active enrolled students in the current quarter, plus every active Admin, via `TransactionalEmailSender`. An admin address already on the roster is sent once. SMTP sends that list on one connection (`sendPlainTextEach`) |
| `FeedbackAdminMailService` | (`!desktop`) After a Feedback item is saved, send plain text to every active Admin account email via `TransactionalEmailSender`. Subject `Feedback OOP - AutoGrader`; body is type, author, and the submitted message. Mail failure does not fail create |
| `LabService` | Lab CRUD helpers (not used by `LabController` currently) |
| `LabCloneService` | Deep-clone lab rubric+OT into a target term; previous-current clone sources; bulk clone with source-term gate. Member and parameter alias lists keep their order while cloned parent UUIDs (and persisted alias-child UUIDs) are newly allocated |
| `SolutionImportService` | Lecturer solution-folder import: group by `challenge_n`, compile+reflect+optional MMD → structure DTO fragments; no structure/OT persist. Reflected member/parameter names and types become one-element alias lists. Enum constants import with null type and scope. Omits compiler-generated constructors when source declares none (class: implicit no-arg only; enum/record: all reflected ctors). Omits javac enum builtins `values()` and `valueOf(String)` on import. Explicit no-arg class constructors import with `isDefault=false`; record canonical ctor from the header counts as explicit |
| `TermService` | Create terms by year, set current term, enroll/remove students, delete non-current quarters (bulk SQL lab wipe via `LabStructureService.deleteLabsCascadeBulk`); optional `copyLabIds` on create clones from outgoing current |
| `StudentAccountExpiryService` | Hard-deletes student-only accounts three quarters after first enrollment |
| `StudentAccountExpiryScheduler` | Daily purge job (`Asia/Ho_Chi_Minh`, 04:00) |
| `StudentTermAccessService` | Current-term enrollment check and enrolled quarter label (`enrolledQuarterName`); an Admin with a current quarter counts as in-term without an enrollment row; upload uses `requireUploadAccess` (one query, bounded TTL success cache + scheduled sweep); other submit paths still use `requireCanSubmit` |
| `StudentDailySubmissionQuotaService` | (`!desktop`) Vietnam-day cap on persisted uploads (`app.submission.daily-max-per-student`, default 30) across all labs; `GET /api/students/daily-submission-quota`; `SubmissionController` + `UploadPersistService` call `requireCanSubmit` (skipped for Admin and desktop) |
| `StudentStreakService` / `DailyStreakRules` | (`!desktop`) Student daily streak: login + 3 submits + 4 fox pets on one Vietnam day adds 1 streak day and `50 + 5 * (day / 5)` points (the bonus stays after each block of 5; day 101 pays 150). The same missions add gacha tickets on the streak row (login 2, pets 1 then 2, each submit 1 up to 3, all three missions 1). `gacha_tickets` is the balance. `POST /api/students/streak/gacha-spend` with `{ count }` from 1 to 10 spends it. `crystals` is the crystal balance. `POST /crystals/grant` (1–10) and `POST /crystals/spend` (1–99) change it. `POST /crystals/exchange` spends crystals for 4000 points each (`CrystalExchange`). Missed day breaks the streak; one restore per calendar month. Upload calls `recordSubmission` after persist when the bean is present. `lock` is the row lock the mascot purchase uses. `addPoints` and `addGachaTickets` are the weekly-ranking credit path |
| `WeeklyRankingRules` / `WeeklyRankingPayoutService` | (`!desktop` payout) Unique-rank Sunday gifts: 1 → 1000 points + 50 tickets, 2 → 800 + 40, 3 → 500 + 30, 4–10 → 300 + 20, 11–20 → 200 + 10. The ledger insert is the idempotency key; a second run does not credit again |
| `StudentMascotService` / `MascotCatalog` / `MascotPurchaseRules` | (`!desktop`) Mascot shop (`MascotCatalog.canonicalId` normalizes hyphen/underscore ids across reads and writes). Fox is free. Normal: Bear 333, Capybara 666, Panda 999, Penguin 1111, Alpaca 1555. Rare: Bunny 2222, Duck 2444, Hải Cẩu 2666, Hamster 2888, Cat 3333, Kangaroo 3555, Red Panda 3666, Shiba 3888, Eagle 4222, Pomeranian 4555, Wolf 4888. Epic: Tinh Linh Hồ Điệp 5888, Huyền Vũ 6666, Thiên Nga Ánh Trăng 7222, Chu Tước 7777, Bạch Hổ 8888, Cửu Vĩ Hồ 9555, Thanh Long 9999. Legendary: Côn Bằng 20000 or 4 Crystals, Cùng Kỳ 20000 or 4 Crystals, Pháp Sư Tinh Tú 30000 or 6 Crystals, Zero2 35000 or 7 Crystals, Linh Lộc 40000 or 8 Crystals, Kì Lân 40000 or 8 Crystals, Công Chúa Nguyệt Hoa 40000 or 8 Crystals. Mythic (`> Legendary`, 3D moving screen-pet): Hoa Tiên Linh Lan, Nữ Thần Thời Không, Chiến Thần Cơ Giáp, Kiếm Đế Hư Không — 75000 pts or 15 Crystals each (shop-only apex tier; excluded from `MascotGachaPools`). `purchase` charges points and inserts `student_mascot_purchase` in one transaction, then equips that mascot. `equip` locks the streak row, backfills ownership for any previously equipped non-starter mascot missing a purchase row, sets `equipped_mascot`, and records ownership for crystal/gacha items. `snapshot` is the practice-token payload (`equipped` + owned ids only) |
| `AdminMascotManagementService` | (`!desktop`) Admin-only Gacha player wallet, pity & pet CRUD (`/api/lecturer/admin-mascots/*`): batched 2-query user/wallet/pity/pet roster (`listUsers`), exact wallet & pity edits (`updateResources` for `points`, `crystals`, `gacha_tickets`, `gacha_pity_count`, `egg_smash_pity`, clamping `crystal_sourced_points <= points`), single-user and multi-user currency deltas & free/paid pet grants (`grantPets`, `bulkGrantPets`), pet swap & `price_paid` edit (`updatePet`), equip/unequip (`setEquippedMascot`), and pet removal (`deletePet`, resetting `equipped_mascot` to `fox` when worn) |
| `GachaRateConfigService` / `StudentGachaService` | (`!desktop`) Singleton `gacha_rate_config` (`id = 1`) CRUD/reset for Admin (`direct_legendary_rate`, `crystal_base_rate`, `point_crystal_rate`, `random_mascot_rate`, `cashback_rate_300/150/60/20`, `soft_pity_start`, `hard_pity_limit`) and authoritative student gacha rolls (`POST /api/students/streak/gacha-roll`, `GET /gacha-config`). `rollSingle` receives an unmodifiable owned set so `executeRolls` always persists newly rolled random and legendary mascots to `student_mascot_purchase` (`price_paid = 0`) before marking them owned for anti-duplication |
| `EggSmashRateConfigService` / `StudentEggSmashService` | (`!desktop`) Singleton `egg_smash_rate_config` (`id = 1`) CRUD/reset for Admin (per-turn Crystal hit rates: default `0%` on turns 1–7, `33.33%` on turn 8 soft pity, `100%` on turn 9 hard pity; `+300/+200/+100` point egg rates with `+50` remainder) and authoritative 9-egg board settlement (`POST /api/students/streak/egg-smash`; every 9-egg board always places 1 crystal—in an unpicked slot when `0%` or missed, or in a chosen slot when hit) |
| `StudentOopBlitzService` / `OopBlitzRules` / `OopBlitzQuestionBank` | (`!desktop`) Server-authoritative OOP Blitz quiz & bug-hunter minigame (`/api/students/oop-blitz/*`): 8 questions/run (`3` Easy 15s, `3` Medium 15s, `2` Hard 20s) covering all 4 kinds via 4 procedural engines (`OopBlitzBugEngine`, `OopBlitzOutputEngine`, `OopBlitzUmlEngine`, `OopBlitzModifierEngine` + `OopBlitzDomains`, 62 templates / ~15,000+ dynamic variants) blended with active custom DB questions, 12-run multi-day anti-repetition, server-enforced timer (`+1.8s` feedback hold + `2s` network grace), combo/speed scoring (`max 100` pts/run), Learn-to-Unlock (`1` free + up to `2` from today's `submit_count`), `250` pts/Vietnam-day cap credited onto `student_daily_streak.points`, `15`-min stale expiry, and unlimited `0`-pt `PRACTICE` |
| `LecturerOopBlitzQuestionService` | (`!desktop`) Lecturer/Admin CRUD, active toggle, validation, procedural/custom bank stats, and JSON bulk import (`<= 500` items) for `oop_blitz_question` |
| `DesktopMascotSnapshotService` | (`desktop`) Local `GET /api/desktop/mascot/snapshot` reads `{APP_DESKTOP_HOME}/data/mascot-snapshot.json` (fox when missing). If the file has `jti`, it GETs production `/api/students/mascot-code/{jti}/bound` (3s, fail-open offline) and writes fox when unbound. `POST /api/desktop/mascot/sync` uses Java `HttpClient` (10s) against `{APP_DESKTOP_HOME}/cloud-api-url.txt` on each import (startup `app.desktop.cloud-api-url` is fallback if the file is missing or blank) |
| `StudentDesktopPracticeBundleService` | (`!desktop`) Current-quarter gate then stream fixed prebuilt zip (`target/OOP-AutoGrader-Practice.zip` or cwd `OOP-AutoGrader-Practice.zip`); no pack export, no env, no request-time zip |
| `LecturerDesktopBulkBundleService` | (`!desktop`) Stream fixed prebuilt lecturer zip (`target/OOP-AutoGrader-LecturerBulk.zip` or cwd `OOP-AutoGrader-LecturerBulk.zip`); **503** when missing; no request-time URL |
| `UploadPersistService` | After grade: one JDBC statement inserts `lab_submission` (`MAX+1`, including lab-level MMD / Declaration / Operational percentages), UPSERTs challenge scores (and those three pillar scores) and progress; snapshot file then detail persist (row already committed) |
| `SubmissionDeletionService` | Full delete of submission graph by submission id list or all rows for a user; `stripDetailRows` drops Class/OT ticks and MMD JSON but keeps score rows |
| `SubmissionRetentionService` | Delete late rows; strip ticks on extra on-time rows outside latest-on-time **per lab** ∪ that lab’s on-time highest; keep those score rows; never clear stored `highest_score` |
| `SubmissionRetentionKeepers` | `idsToPrune` = late only. `idsToStrip` = on-time except latest ∪ highest (one full-detail row when they match) |
| `SubmissionRetentionScheduler` | Nightly backfill (`!desktop`, 05:00 Vietnam) |
| `SubmissionSidecarCleanup` | Remove `_compile_errors`, `_package_normalization`, `_mmd_meta`, `_parsed_snapshot` files for pruned or stripped submission ids |
| `PresenceService` | In-process last-seen map of signed-in emails; `GET /api/presence` heartbeats when a JWT is present; Bearer with failed session validity returns 401 (SPA hard-cut); `DELETE /api/presence` removes that email; unique count within 30s |
| `StudentHistoryService` | Student `my-history` / `my-labs` read APIs |
| `SubmissionAttemptNumbers` | Next `lab_submission.attempt_number` (`MAX+1`; not the client path value) |
| `ChallengeService` | Challenge sidebar scores + per-submission breakdown (stored or recomputed from element results); student `GET /api/labs` uses `listSidebarChallengesByLabIds` (no score load) |
| `ParsedSubmissionSnapshotStore` | Per-challenge parsed Class/MMD display snapshots (`_parsed_snapshot/`) for result tabs |
| `ClassStructureService` | Class / MMD / testcase tabs: GET and upload `lab_result` use `LabRubricCache` + `buildClassDataFromRubric` / `buildMmdDataFromRubric` / persisted testcase rows + `TestcaseResultMapper`; GET `/mmd` prefers `submission_challenge_result.mmd_outcomes` over Class `correctIds` when present; **`DisclosureMode.STUDENT`** redacts rubric fallbacks for student JWT and upload paths; **`DisclosureMode.LECTURER`** when lecturer passes `studentId`; class-shell display includes declared Extends/Implements via `HeritageShellMatcher`; student GET `/testcases` returns `[]` when no persisted OT results |
| `TestcaseRubricService` | Lecturer operational testcase GET/PUT; upsert invocations by client UUID; save 422 guardrails; structure-delete reference scan; `requireChallengeAccessible` for dry-run |
| `TestcaseDryRunService` | Reference Java compile + `gradeSingle` preview; reuses local worker (`SharedLocalWorkerCache`) and compiled classes (`DryRunCompileCache`, default 5s TTL via `app.grading.dry-run-compile-idle-ttl-ms`) |
| `DryRunCompileCache` | Fingerprint-keyed classes dir reuse for unchanged dry-run reference sources |
| `FeedbackService` | (`!desktop` controllers) Create Bug/Contribution with stamped IRN+name; convert PNG/JPG to WebP; after save, `FeedbackAdminMailService` emails active Admins (bean absent on desktop). Lecturer list/detail/status/reply/download; delete Resolved — soft-archive (`archived_at`) when a reply exists, else hard-delete. Author `GET /replies` includes archived replies and omits snapshots at/before `author_reply_cleared_at`; forever-hide of a `feedback-reply-` key advances that watermark (via `StudentNotificationDismissService`); `DELETE /replies` is a no-op. Attachments in Postgres `bytea` |
| `FeedbackImageConverter` | ImageIO PNG/JPG → WebP (quality ~80, longest side 1920). Fail 422 instead of storing original raster |

## Local Contracts

### Submission folder layout

Per upload request (unique `requestId` prevents collisions):

```
<submissions or desktop data/submissions>/<sanitized_irn>/<requestId>/challenge_<N>/
  classes/       → compiled .class output (sources compiled from memory; no _sources_tmp)
```

- `.mmd` files are accepted in uploads but not written to disk on the hot path; use `MmdPersistenceHook` for near-future archival
- Challenges are compiled in parallel (`app.compile.parallelism`, default 4) on the dedicated `compileExecutor` pool

- Multipart filenames carry relative paths from the dropped folder (see `DropZone.jsx`)
- Challenge detection regex: `challenge[_-]?(\d+)` (case-insensitive)
- Only `.mmd` and `.java` files inside recognized challenge folders are compiled; `root/.git/**` is accepted for plagiarism and ignored by compile grouping
- Student Java sources with `package` declarations are normalized to the default package before compile (`StudentSourceNormalizer`); same-challenge cross-imports are stripped, JDK imports preserved
- Student upload and lecturer bulk/dry-run compile only sources that declare a rubric class simple name for that challenge (`RubricCompileSourceFilter`). Lecturers must put every type needed to compile graded work on the rubric; extras (`Application`, demos) are omitted. `processUpload(..., null)` disables the filter (tests). Rubric join for filtering runs after path grouping inside `processUpload` so load still overlaps grouping
- `SubmissionStorageService.deleteFolder()` removes the entire request folder after grading (`persistExecutor`, not the upload thread). The same 2-thread pool also runs detail UPSERT, sidecars, and plagiarism inspect. Upload rubric overlap uses `rubricOverlapExecutor`, not this pool.

### Java compilation

- `JavaCompilerService.compileSources(sources, outputDir)` returns `CompileOutcome`: one group javac on the happy path; mixed failure wipes any partial first-pass `.class` output, then remainder-compiles sources that have no ERROR diagnostic and are not attributed dependents into `classes/` (do not skip remainder when leftover `.class` files exist)
- Reuses one `JavaCompiler` instance and a per-thread `StandardJavaFileManager` with empty `CLASS_PATH` (JDK types only; not the Spring Boot classpath). `initCompiler` warms javac with a throwaway `Warmup` compile so the first student upload is not the cold hit
- Compiler options: `-d <outputDir>`, `-encoding UTF-8`, `-proc:none`
- Mixed javac does not throw. `SubmissionStorageService` keeps survivor `.class` files and records per-class diagnostics (`ChallengeCompileErrors`). I/O/setup still uses `failedChallenge`
- Compile diagnostics appear on Class tab cards via `ClassDetailDTO.error`. Lines follow the convention in `compile/AGENTS.md` (`CompileErrorMessage`).
- Empty source list returns without invoking the compiler
- Lecturer dry-run uses the same `CompileOutcome` + `CompileClassAttribution`; mixed reference compile is a preview DTO (`ERROR` if the testcase touches a failed type), not HTTP 422
- With `app.grading.timing-log=true`, `SubmissionStorageService` prints a `[timing] Compile <challenge>` block (`build sources`, `javac`, `count`, `total`)

### Authentication

- `GoogleTokenVerifier`: calls `https://oauth2.googleapis.com/tokeninfo`, checks audience, expiry, `email_verified`, domain `eiu.edu.vn`
- `JwtService`: HS256 signing key derived once at construction from `jwt.secret` / `JWT_SECRET` (≥32 bytes); missing or too-short secrets fail startup
- `UserService.authenticateByIrn()`: maps DB roles to `STUDENT` / `LECTURER` / `ADMIN` strings; inactive accounts are rejected. Admin lab uploads are graded and returned, then discarded (no progress, streak credit, plagiarism, or overview cache invalidation). The response sets `persisted` false and includes student-safe `lab_result` trees (MMD, Declaration, Operational Test); the SPA renders those trees and does not GET `/class`, `/mmd`, or `/testcases` for that attempt
- `PasswordResetService`: `POST /api/auth/forgot-password` (email lookup, inactive rejected) and `POST /api/auth/reset-password` (opaque token in body; inactive users rejected at complete as well as request); tokens stored hashed in `password_reset_token` (see `docs/plans/sql/password_reset_token.sql`)

### User management

- Bulk create inserts rows with 1-second delay between each
- Hard delete (`deleteUser`) removes progress, enrollments, ledger, and tokens, then `SubmissionDeletionService.deleteAllSubmissionGraphForUser`, then the `user_account` row; clears session-version cache for that email so live JWTs fail the filter
- Soft suspend bumps `session_version` so the live JWT is rejected (SPA presence probe or any `apiFetch` then hard-cuts to login)
- Google upsert creates a new student account on first-time setup; sets `user_account.create_at` (Vietnam `timestamptz`) on create, lecturer `createUser`, and on first successful `POST /api/auth/google` when the column is still null
- Inactive users cannot log in (IRN or Google)
- Google inactive login returns HTTP 423 so the SPA does not treat it as first-time setup (unregistered remains 403)

### Terms

- Lecturers create a term under an academic year label (reused if it exists) and optional dates
- Optional `copyLabIds` on create: validated against the outgoing current quarter before the term is saved; after create (and optional set-current), labs are deep-cloned best-effort onto the new term (`LabCloneService`); per-lab clone errors are returned on `TermSummaryDTO.cloneErrors` without rolling back the quarter
- One term is current (`is_current`); set via `POST /api/lecturer/terms/{id}/current`
- Enroll only active students; out-of-term active students can still log in and read history, not submit
- Remove from the **current** term bumps `session_version` (force logout of live JWT); remove from a non-current term does not
- Excel import matches an existing user by **IRN (`student_code`) first, then email**; extra columns (including Fullname) are ignored for matching. Unmatched rows are skipped and returned for lecturer Details.
- Import, enroll, and term list use batched queries (user lookup by IRN list and email list, enrollment ids, grouped student counts, `saveAll`)
- Current-term membership is `existsByUser_IdAndTerm_CurrentTrue` (no extra current-term fetch)
- `findCurrentTerm()` loads the current term row only (no academic-year join); year is fetched on term list
- `GET /{termId}/roster` loads enrolled + available students in one enrollment fetch plus `findActiveStudents`
- Set current term uses one bulk `UPDATE` (`clearOtherCurrent`) instead of loading every current row; student account expiry purge runs on the daily scheduler only (not when the current quarter changes)
- Term roster enrolled list includes only active students; available list is active students not yet enrolled
- `DELETE /api/lecturer/terms/{termId}` removes enrollments then the quarter; blocked when the quarter is current. Non-current quarters cascade-delete their labs first (Solution Management is current-term only, so leftover clone shells would otherwise trap the quarter).
- Lecturer grade overview (`GET /api/lecturer/grade-overview`) scopes to the current quarter: active enrolled students and that quarter's labs only

### Lab clone

- `GET /api/lecturer/labs/clone-sources` — labs from the previous-current quarter (ordinal: yearLabel desc, termNumber desc; entry after current). Empty when none.
- `POST /api/lecturer/labs/clone` — bulk deep-clone into `targetTermId`; source labs must belong to previous-current (403 otherwise). Returns created + per-lab errors.
- `GET /api/lecturer/terms/{termId}/sync-labs` — labs from every other quarter whose name is not already in the target quarter (for Terms page sync UI).
- `POST /api/lecturer/terms/{termId}/sync-labs` — deep-clone selected source labs into that quarter; sources may span multiple quarters (not the target); rejected when the target quarter already has a lab with the same name (case-insensitive).
- Clone path: load source rubric/OT in a short read TX, then `createLab` → remap UUIDs (including member/parameter parents while retaining ordered alias values) → `saveLabStructureInsertOnly` (creates new alias-child UUIDs) → `persistClonedTestcasesBatch` (batched membership + insert-only) in `REQUIRES_NEW`. Multi-lab clone overlaps up to 4 write transactions. Submissions are never copied. Postgres needs Hikari `stringtype=unspecified` (with `reWriteBatchedInserts`) so VARCHAR-mapped OT enums cast into native enum columns on flush.

### Operational testcase save

- `PUT .../testcases` upserts by client UUID (testcase, invocation steps, assertions). Delete only omitted child ids — never delete-all-reinsert
- Types are `UNIT` and `COMPOSITION` only. UNIT: exactly one invocation; no `instanceName`, `$instance` args, rubric-class object args, lecturer-set `receiver_constructor_id`, or equals() object checks. Instance methods get a hidden receiver at dry-run/grade (no-arg when available, else default literal constructor args)
- `LocalDate` arguments and LocalDate field/return expecteds must be canonical `yyyy-MM-dd` (save 422 otherwise). JSON `null` is not a date. Unit hidden receivers still pass `null` when the lecturer does not supply that constructor argument
- COMPOSITION: 1–44 ordered steps. Constructor steps and static named rubric-class returns require `instanceName` (product name). A constructor step may name a challenge class via `dispatchClassId` with no `constructorId` and empty params; save stores that as the implicit default constructor (no structure row). ENUM classes and UNIT tests cannot use it. Instance-method `instanceName` is the receiver already constructed; the return does not overwrite that name. Method steps may set `repeat_count` (1 through `Integer.MAX_VALUE`) to loop the same invocation. Caps: 44 steps, 10 named instances
- Invocation `order_index` is unique per testcase. Save parks kept steps at `MAX_STEPS + i`, deletes omitted rows, then writes final `0..n-1` so removing or reordering earlier steps cannot collide on `UNIQUE (testcase_id, order_index)`
- `$instance` args (Composition only) must name an earlier constructor or named static return and match the rubric parameter type (class simple name). JSON `null` is allowed for a rubric-class parameter (no instance). Any other non-instance value is HTTP 422
- GET returns `testcaseType` plus ordered `invocations`. No `oopPrincipleTag`, COMPARISON instances, or per-testcase weight
- `LabStructureService.deleteClassCascade` blocks when a class is still referenced as a leftover `dispatch_class_id` target (`RubricMemberKind.CLASS`)
- `LabStructureService.deleteLabsCascadeBulk` / `deleteLabCascade` wipe labs with ~20 set-based SQL statements (runtime → OT → members → classes → challenges → lab) — do not use per-entity cascades for term delete on Neon
- `LabStructureService.saveLabStructure` (editor) and `saveLabStructureInsertOnly` (clone) both defer intermediate flushes to one commit flush (Neon RTT). Editor still loads `SaveContext` and upserts; clone uses an empty save context (master data only). Insert-only `emptySaveContextForInsert` flushes first so same-TX `DesktopMasterDataResolver` SCOPE/DECLARING_TYPE rows are visible to `findAll` (else pack import 400 Invalid scope id). New parameters with client UUIDs use `entityManager.persist` (not Spring Data `save`→`merge`) before alias children. Deleting a method/constructor (or omitting parameters) uses `deleteParametersWithAliases` so managed `ParameterNameAlias`/`ParameterTypeAlias` rows hydrated by `loadAliases` are removed before parents — bulk parameter deletes alone leave those aliases in the session and `deleteGradingRows` flush throws `TransientPropertyValueException`. Parameter name aliases may be type-only `""` (legacy pack `parameterTypes`); save keeps that blank instead of 400 so declaration matching stays type-only
- `LabStructureService.updateLabPrefix` stores `Official`, `Practice`, `Midterm`, or `Final` only. Structure save does not copy prefix from the editor payload, and clone does not copy the source lab's prefix (the new lab stays the entity default `Official`)
- Editor `PUT .../structure` accepts `LabStructureSaveRequest` with optional `replacedChallengeIds`: one set-based `deleteAllForChallenges`, cascade-delete class trees with `skipTestcaseGuards` (challenge rows kept for stable ids), flush, then upsert challenge fields + insert-style child sync (solution-import replaces). Deleting a field, method, constructor, or relation also deletes its `submission_field_result` / `submission_method_result` / `submission_constructor_result` / `submission_relation_result` rows so a graded lab can be rebuilt. `lab_submission` and `submission_challenge_result` stay. No N× `PUT .../testcases` wipe from the SPA
- Structure save claims every non-null parameter UUID once across the full payload; reusing a new or existing parameter id under another method/constructor is rejected before member persistence.
- Zero-pillar gate (`ChallengePillarApplicability`): structure PUT and OT PUT reject when `!hasClass && !hasMmd && !(hasTestcase && OT count > 0)` after the write (`400` with a clear lecturer-facing message). Parked OT rows (`hasTestcase=false`) do not count. Insert-only save (clone / desktop pack) skips it: OT is written after structure, and packs replay historical flags. Solution import leaves `hasClass=true` and `hasTestcase=true` (does not auto-off from missing Java / OT).
- Clone OT write batches membership loads for all challenges and sets FKs via `EntityManager.getReference` (no per-member SELECT)

## Work Guidance

- Submission pipeline changes must keep folder naming compatible with `GradingService` challenge regex
- Invalid upload structure / I/O setup failures may still use `SubmissionProcessingException` (`GlobalExceptionHandler` HTTP 422). Mixed javac keeps survivors and records `ChallengeCompileErrors`; lecturer dry-run mixed compile returns preview ERROR DTOs — do not throw HTTP 422 for javac diagnostics
- MMD-only challenge folders (no `.java`) still produce a `ChallengeResult` with `classFileCount=0`. Class reflection scores 0% for that challenge. Operational testcases on it are recorded as failed and are not invoked.
- `processUpload` deletes the submission folder when any parallel challenge task fails
- Do not persist submission temp files beyond the upload request lifecycle
- Auth service changes affect both `AuthController` and `SubmissionController` JWT parsing
- Upload access is `requireUploadAccess` (one query, successful results cached `app.upload.access-cache-ttl-seconds`). `GET /api/labs` calls `rememberSuccessfulAccess` after enrollment is proven. Student GET challenges/stats use `requireUploadAccess`. Do not add serial `findByEmail` / `findByIdWithTerm` / `findCurrentTerm` / `isEnrolled` back onto `POST .../upload`
- `UploadPersistService` owns the post-grade write: one JDBC statement (`GradingResultJdbcWriter.persistUpload`) inserts `lab_submission` with `MAX(attempt)+1` and the final score, UPSERTs challenge scores, and UPSERTs progress. Do not split that into Hibernate flush + extra statements. Schedule detail UPSERT after that statement succeeds (autocommit).

## Verification

- Compile path: upload `.java` files via frontend `DropZone`, confirm `classes/` populated before cleanup
- Auth: `POST /api/auth/google` and `POST /api/auth/login` via Swagger or frontend login
- Term access: `support` `StudentTermAccessServiceTest` (inactive and out-of-term submit rejected; `requireUploadAccess` 401/404/403; success reused within TTL; `rememberSuccessfulAccess` skips the query)
- Term import: `support` `TermServiceImportTest` (IRN or email match enrolls; missing accounts returned as `notFoundStudents`)
- Term current membership: `support` `TermServiceCurrentTermTest`
- User suspend: `support` `UserServiceTest` (student inactive; lecturer/dual-role rejected; hard-delete bulk-purges grading rows)
- Password reset: `support` `PasswordResetServiceTest` (inactive `completeReset` is 404 and does not write the hash)
- JWT signing key: `authorization` `JwtServiceTest` (same secret verifies across re-init; missing/blank/short secrets fail at construction)
- Active users: `unit` `PresenceServiceTest` (unique email, expiry, leave); `authorization` `PresenceControllerTest` (public GET, JWT heartbeat, JWT leave)
- Class tab display: `support` `ClassStructureServiceShellDisplayTest` (JPA bundle and from-rubric snapshot shells, including Extends/Implements; `challengeById`)
- Compile-error convention: `support` `CompileErrorMessageTest`, `support` `CompileClassAttributionTest`
- Student javac isolation: `support` `JavaCompilerServiceTest` (JDK types compile; Spring classpath types do not)
- Class/MMD disclosure: `support` `ClassStructureServiceDisclosureTest` (student mode redacts missing/wrong rubric labels; lecturer mode keeps them; MMD outcome overrides Class correctIds)
- MMD outcomes codec: `unit` `MmdOutcomesCodecTest` (round-trip present/typeOk + member flags)
- History stats: `support` `StudentHistoryServiceTest` (one aggregate row for scope stats)
- Student dashboard lab list: `support` `ChallengeServiceTest` (sidebar challenges grouped, no scores) and `support` `StatsServiceTest` (batched attempt stats)
- Deadline email: `support` `LabDeadlineEmailServiceTest` (anti-join candidates, no per-student ledger exists); scheduler rate/enabled via `app.deadline-reminder.*` (default hourly; off when `app.deadline-reminder.enabled=false`)
- Current-term lecturer mail: `support` `CurrentTermMailServiceTest`, `SmtpTransactionalEmailSenderTest` (one SMTP `send` for the roster); `authorization` `LecturerTermMailAuthorizationTest`
- Feedback admin mail: `support` `FeedbackAdminMailServiceTest`; `unit` `FeedbackServiceCreateTest` (notify after save; mail failure still creates)
- Structure save: `support` `LabStructureServiceSaveTest` (one inheritance/realization pair per source class); `integration` `LabStructureReplaceSaveIntegrationTest` (replace-aware save keeps challenge id + SCR, wipes OT, rebuilds classes on H2 desktop; omit-class save with existing parameter aliases flushes cleanly)
- Lab clone: `support` `LabCloneServiceTest` (previous-current ordinal, source-term gate, UUID remap + structure/OT save)
- Solution import: `unit` `SolutionImportServiceTest`, `SolutionImportExplicitConstructorsTest` (partial compile, Java-only/`hasMmd`, nested static outer link, implicit default ctor omission); auth via `SecurityAuthorizationTest` solution-import cases
- Operational testcase save: `support` `TestcaseRubricServiceTest` (Unit/Composition guardrails, upsert-by-id, park-delete-compact)
- Upload persist: `support` `UploadPersistServiceTest` (one SQL write before snapshot and detail schedule)
- Submission retention: `support` `SubmissionRetentionServiceTest`, `SubmissionRetentionKeepersTest`, `SubmissionDeletionServiceTest`

## Child DOX Index

| Path | Scope |
|---|---|
| `compile/AGENTS.md` | In-memory javac, per-class attribution, Class-card compile-error convention |

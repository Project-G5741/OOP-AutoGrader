# Concepts

Shared domain vocabulary for this project — entities, named processes, and status concepts with project-specific meaning. Seeded with core domain vocabulary, then accretes as ce-compound and ce-compound-refresh process learnings; direct edits are fine. Glossary only, not a spec or catch-all.

## Grading pipeline

### Submission upload compile
The pre-grading slice that receives a multipart folder, validates path structure, compiles each challenge's `.java` files in parallel, and writes `.class` output under `challenge_N/classes/`. Sources are compiled from memory; MMD files stay in the multipart map for grading without disk staging on the hot path.

### Intra-challenge compile isolation
Compile-failure rule inside one challenge: a class that does not compile, and any class that references it, fail as a whole; classes that still compile keep Class-tab scores and their share of the challenge score. Sibling challenges already isolate independently; this rule is the same-challenge counterpart. Dependent Class-tab lines use `See {Upstream}` rather than repeating the root syntax error. Display copy is the Class-card compile line convention in `backend/src/main/java/com/eiu/capstone/backend/service/compile/AGENTS.md`. When student upload runs operational tests, mixed javac marks ERROR only for tests whose invoked types failed javac (same rule as lecturer dry-run).

### Package normalization
Pre-compile transformation of student Java sources that removes `package ...;` declarations and same-challenge cross-imports so all classes compile into the default package. Grading rubrics and reflection use simple class names against flat `classes/` output; when normalization runs, students see a non-blocking warning that package declarations were ignored.

### Qualified rubric class name
A rubric class entry's grading identity: the simple `name` when no outer class is linked, or `Outer.Inner` when an optional outer-class link points to another class in the same challenge. Used to match compiled nested types (`Outer$Inner.class`) during class-reflection grading.

### Outer-class link
Optional rubric relationship from a nested class entry to its enclosing class within the same challenge. Flat rubric rows (not a nested editor tree); enables qualified-name matching and disambiguates simple-name collisions between nested classes under different outers.

### Declared heritage pair
A class's optional Extends or Implements target, authored on the class editor as the same inheritance or implementation relationship the MMD diagram uses. Java class-shell grading compares the compiled type's declared superclass (Extends) or declared interfaces (Implements) to that target. Independent of the outer-class link used for nested types.

### Static nested flag
Rubric boolean on a nested class entry indicating whether the student's nested type is expected to be `static`. When set, the class-reflection grader compares `Modifier.isStatic()` on the parsed class; when clear, the nested type is treated as a non-static inner class and constructor matching strips the compiler-injected implicit outer-instance parameter.

### Upload hot path
The student-visible wait from `POST .../upload` until scores return. Serial stages on the request thread: one-query access check (cached briefly on success; warmed by `GET /api/labs`) → parallel compile overlapping rubric cache load → when any challenge has OT, one **OT host lease** (`workerJvmSlot` + borrow) covering challenge class parse via session `reflect` IPC then lab-wide OT `batch` (class+MMD still parallel per challenge on `gradingExecutor`; session reflect is serialized on the handle; in-worker OT capped by CPUs) → otherwise parallel class + MMD with one-shot worker `--reflect` on the slot → thin student `lab_result` assemble → one persist SQL (insert with `MAX+1` and final score, challenge scores, progress) → snapshot plagiarism signals. Temp-folder delete, detail UPSERT, and plagiarism inspect run on `persistExecutor` after persist succeeds. Lecturer flags typically appear within a few seconds. Dominating stages and complexity: `docs/GRADING_WORKFLOWS.md` §14.

### Lab submission
A student's single graded attempt for a lab, keyed by user, lab, and attempt number. One row in `lab_submission`. Each upload inserts a new attempt (`MAX(attempt_number)+1`); the URL attempt segment is not used to overwrite a prior row.

### Submission retention
Cloud-only post-persist policy that keeps every **on-time** `lab_submission` score row. Full Class/MMD/OT ticks stay only on the **latest on-time** attempt and the **highest on-time** attempt (one full row when they match). Older on-time attempts stay as score-only. Every late attempt is deleted. Runs after each upload, on startup backfill, and on a nightly batch job. Desktop profile disables it.

### Submission result
A persisted per-element grading outcome (field, method, constructor, or challenge) tied to one lab submission. Natural key is submission plus rubric element id; re-grades update the same row.

### Rubric snapshot
An in-memory, immutable graph of the lab's expected OOP structure (challenges, classes, members, class relations) loaded once per grading request, optionally from cache.

### MMD grading
Diagram-side grading of an uploaded `.mmd` file: parse Mermaid `classDiagram` syntax (per `grading-mermaid-oop-class-diagrams.md`) into rubric entity shapes, compare against the lecturer solution, and persist per-element pass/fail for the MMD tab. Under the rebuilt three-pillar model, MMD is one independent grading pillar (not AND-merged with Java at score time).

### MMD parse error
A fatal parser failure on a submitted `.mmd`. All MMD-applicable rubric elements score incorrect; a human-readable error message is persisted and shown on the student MMD tab. Upload still succeeds.

### Grading pillar
One of up to three scoring slices per challenge: `.class` reflection / Declaration Test (applicable when the challenge's Declaration flag is true; default on), `.mmd` diagram (applicable when the challenge's `has_mmd` flag is true), or operational `testcase` invocations (applicable when the challenge's OT flag is true and it has at least one authored operational testcase; default flag on; authored rows may remain when the flag is off). Challenge score is the weighted mean of applicable pillars using `class_weight`, `mmd_weight`, and `testcase_weight`. Inapplicable pillars are omitted from student result tab navigation, not shown as "not scored." A challenge must keep at least one applicable pillar.

### Declaration Test
The Class-tab name for the class grading pillar: the class shell plus fields, methods, and constructors compared to the rubric. A member earns its points only when every graded declaration attribute matches; otherwise it earns none. Distinct from MMD grading and from operational testcases. Lecturer breakdowns for the same pillar are titled Declaration Score.

### Declaration alias lists
Lecturer-authored ordered lists of acceptable names and datatypes (or return types) on a rubric field, method, or parameter. Matching is Cartesian: the student’s name may be any listed name and the type any listed type. The first entry in each list is the primary used for expected/display; other entries are match-only. Constructor and class names are not aliased. The same lists apply to Declaration Test and MMD. Aliases are never system-generated.

### Scoring weight
A positive integer (default 1) that scales how much a challenge, class shell, MMD pillar, or operational-testcase pillar contributes to the next rollup. Lecturers set weights only in Solution Management. Labs have no weight. A testcase has no per-testcase scoring weight. Challenge-level `testcase_weight` affects student totals when the testcase pillar is applicable.

### Operational testcase
A rubric-linked check that invokes compiled Java via reflection (`Constructor.newInstance` / `Method.invoke`) and evaluates one or more assertions (return value, field state, stdout, exception type, or object check). Types are **Unit** and **Composition** (`testcase_type` `UNIT` | `COMPOSITION`). Rubric shape: `testcase` → ordered `testcase_invocation` rows + `testcase_assertion`. Student upload runs applicable testcases through the isolated worker when the challenge has authored rows; lecturer dry-run uses the same grader path.

### is_hidden (testcase)
Rubric flag on `testcase`. When `false`, the row is an **example** testcase: students see name, pass/fail, and full Input / Expected / Your Output (plus expanded assertion detail). When `true`, the row is **hidden**: students see name and pass/fail only — no input, expected, or actual strings in API or UI. Students never see Unit, Composition, or Call-as labels.

### Primary assertion
The assertion that drives a testcase's collapsed I/O card **expected** and **actual** display (`expected_display`, `actual_display`). For Composition, the grader first picks the earliest invoked step that failed an assertion (or the last run step if every assertion passed), then applies kind priority on that step: STDOUT → RETURN_VALUE → FIELD_STATE → EXCEPTION; within the same kind, lowest `order_index` wins. **Input** on the card lists every authored scenario step (newline-separated), derived from the rubric at read time. Other assertions appear in the expanded stacked view only. Student and lecturer result cards use this selection.

### Receiver construction (testcase)
How an instance method gets its `this`. A **Unit** instance method uses a hidden receiver on the worksheet’s context class — the class the lecturer is testing, including when the selected method is declared only on an Extends ancestor (no-arg constructor when bytecode provides one, otherwise the shortest constructor fillable with literal defaults such as `0` or `""`); that construct is not a step, not named, and the lecturer cannot set `receiver_constructor_id`. **Composition** passes a named receiver already created in an earlier step (`instance_name` is the receiver, not a distinct return-name column).

### Named instance (testcase)
A live student/rubric-class object in a **Composition** test, addressable by a lecturer-chosen name in later steps (including as `{"$instance":"name"}` arguments). Names are required on constructor results and on static factory returns that produce a rubric-class object. Instance-method `instance_name` is the receiver already in the registry; the method return does not overwrite that name. Unit tests have no named instances. Enum constants are not named instances — see enum constant literal.

### Enum constant literal (testcase)
A lecturer-authored simple constant name (e.g. `BIRTHDAY`) in an **ENUM**-typed operational-testcase argument or FIELD_STATE / RETURN_VALUE expected value. Required and non-null when the slot’s type is a rubric ENUM class. Resolved against the compiled enum at dry-run and grade; not selected from the Composition named-instance registry and not created via a CONSTRUCTOR step.

### Unit operational testcase
A lecturer-authored operational test of exactly one constructor or method invocation, plus at least one assertion. Closed worksheet: pick the member, then assertions. The method member list includes the context class’s own methods and Extends-ancestor methods (declaring-class labels such as `Shape.draw`; closer declarations hide farther same-signature ancestors). No `$instance` arguments, no named objects, no equals(). ENUM-typed arguments and expected values use enum constant literals. Constructors use **FIELD_STATE** (and **EXCEPTION**) only. Non-primitive **method** returns on Unit may use **RETURN_VALUE** and/or **FIELD_STATE** on the **return type’s** fields (not the hidden receiver). A Unit static method has no receiver.

### Composition operational testcase
A lecturer-authored operational test of 1–44 ordered constructor and/or method invocations that share **named instances**, with at least one assertion on the testcase as a whole. A method step’s eligible methods include the receiver context class’s own methods and Extends-ancestor methods (same declaring-class labels and override-hide rule as Unit). A method step may set **repeat count** (1 through `Integer.MAX_VALUE`) to invoke the same call multiple times without extra authored steps. Setup steps may carry zero assertions. equals() against another live named object is Composition-only. An unaccepted throw stops the sequence; later steps do not run and their assertions fail as not executed.

### Call as (Composition)
Lecturer choice on a Composition method step: look up the method on a selected parent or interface type from the receiver’s Extends/Implements heritage, then invoke on the **same named receiver** so polymorphic override behavior is what is graded. Java shape: `Shape s = circle; s.draw();` — one object, not a second `new`. Leaving Call as unset keeps concrete lookup on the receiver’s class, including Extends-inherited methods (Java shape: `Square s = new Square(); s.draw();` when `draw` is declared on `Shape`). Call as is a step capability, not a separate testcase type. Unit worksheets do not offer it.

### Testcase type
Lecturer choice at create: `UNIT` or `COMPOSITION`. Two different authoring canvases, not principle tags on a shared scenario. Switching type replaces the other flow’s graph. Students never see the type name. Polymorphism, inheritance, and encapsulation are not operational-testcase types this ship; override proof uses Composition **Call as**, not a third type.



### Testcase rubric graph
The persisted testcase authoring shape: one `testcase` row (`UNIT` or `COMPOSITION`, `is_hidden`, no per-testcase weight) plus ordered `testcase_invocation` rows and `testcase_assertion` rows. Child rows upsert by client UUID. Invocation `order_index` uses park-delete-compact so uniqueness cannot collide mid-save. Lecturers edit this graph in Solution Management and save it via a dedicated PUT endpoint separate from lab structure save. Shipping the rebuild wipes existing operational-test graphs; lecturers re-author. There is no `testcase_instance` table, `oop_principle_tag`, or `COMPARISON_RESULT`.

### Sync-by-presence (testcase save)
The lecturer testcase PUT contract: testcase ids omitted from the payload are deleted from the challenge; ids present are upserted. Child invocation and assertion rows must be updated in place by client UUID — not delete-all-then-reinsert — because graded submissions reference `testcase_assertion.id` with `ON DELETE CASCADE`.

Invocation steps also have a unique dense order per testcase. Compact that order only after kept rows occupy a range above any real step index and omitted rows are gone: uniqueness is checked immediately, so writing final indexes before extras are deleted collides even when the committed graph would be valid.

### Testcase invoke executor
Retired name for serializing student invoke in the API JVM. Operational invoke now runs in the isolated testcase worker; the host allows one worker JVM via `workerJvmSlot` on the HTTP thread.

### Isolated testcase worker
A separate JVM process that executes operational testcase target classes for **student upload** / **lecturer bulk** (when the lab has applicable OT) and **lecturer dry-run**, so a crash or unkillable loop cannot terminate the API JVM. Both Unit and Composition reuse the `scenario` / `batch` worker ops plus a request-local named-instance registry. Live sessions also support NDJSON `reflect` for class parse under an OT host lease. Callers acquire `workerJvmSlot` (capacity 1) on the HTTP thread and borrow from `SharedLocalWorkerCache` (default short clean TTL `worker-idle-ttl-ms=5000`; park also when slot waiters exist; dirty/hang never park). Upload/bulk send one lab-wide `batch` with per-item `classesDir`; the worker may run scenarios in parallel up to available processors. Host transport wait uses `⌈T/P⌉ × τ + 30s`. The worker starts from an allowlisted environment, does not load the grading-harness classpath, and truncates captured stdout. On Render (`STUDENT_DENY_ENABLED=true`) the OT worker also installs a Java deny policy for student frames; a blocked call fails the test with `This call was blocked.` Class-tab `--reflect` and this PC / both desktop apps stay on the open worker. The API scores from serialized untrusted outcomes. Class-tab GET and no-OT uploads keep one-shot worker `--reflect` on the same slot (in-process fallback if the JAR is missing); javac compile stays in the API process. Distinct from intra-challenge compile isolation (a scoring rule).

### OT host lease
Product name for one `workerJvmSlot` hold on upload/bulk when the lab needs operational testcases: borrow one worker session early, run challenge `--reflect` on that session, then the lab-wide OT batch on the same handle, then release. Transport wait for the batch accounts for in-worker pool parallelism. Clean local release may warm-park under demand + short clean TTL; hang dirt destroys and never parks. Class-tab GET and no-OT labs keep a separate `--reflect` path. Capacity stays 1. Requirements: `docs/plans/2026-11-14-002-perf-ot-host-path-package-plan.md`.

### Student deny policy
Java-level deny installed only in the Render operational-test worker. Student frames cannot open a socket, start a process, or touch the filesystem except to read `.class` files under that test's classes directory. A blocked call fails the test with `This call was blocked.` Compile, Class-tab load, this PC, and both desktop apps stay on the open worker. It is not a kernel jail. See `docs/SANDBOX_RUNNER_DEPLOY.md`.

### Sandbox wake lease
Trial keep-awake window for the Azure VM that hosts container sandbox OT: a successful login on the sandbox-enabled local API wakes the VM and starts a **15-minute** window; OT on that API refreshes it; expiry with no OT sleeps the VM. Distinct from the OT host lease (`workerJvmSlot`). Requirements: `docs/plans/2026-11-27-001-feat-azure-vm-sandbox-ot-trial-plan.md`.

### Serialized invocation outcome
Untrusted facts returned from the isolated testcase worker over IPC: return value JSON, stdout, field snapshots, exception names, object-check facts (`objectTypeSimpleName`, `objectFieldSnapshots`, `equalsNamed`), and an error message. The API treats this payload as data only — scoring keys such as `passed` are ignored if present. Kind is a wire-level string (normal, threw, timed out, error) that the grading layer maps to trusted outcome semantics before assertion evaluation. The exact error `This call was blocked.` is a failed test, not an infrastructure error.

### Assertion kind
The category of check applied to an invoke outcome: return value, field state, stdout, or exception type. Constructor steps allow **FIELD_STATE** and **EXCEPTION** only (no RETURN_VALUE). Composition non-primitive **method** returns may use RETURN_VALUE with `{ "$objectCheck": "EQUALS", "$instance": "name" }`. Field expectations use **FIELD_STATE** with a rubric field id, not legacy field-map JSON. For a FIELD_STATE target type (constructed instance, receiver, named object, or non-primitive return type), eligible fields include that class’s own rubric fields and fields declared on every Extends ancestor in the challenge structure — Java-like inherited field checks, same flat Field dropdown in Unit and Composition. There is no `COMPARISON_RESULT` kind. A testcase passes only when every configured assertion passes.

### Testcase I/O card
Expandable result card per testcase: INPUT (formatted invocation), EXPECTED OUTPUT, YOUR OUTPUT. Collapsed view uses primary assertion display fields; expanded view stacks every assertion's EXPECTED/YOUR pair under one shared INPUT. Example testcases show full I/O; hidden testcases show pass/fail only.

### lab_result bundle
Upload-time JSON payload keyed by `challenge_<N>` where `N` is the challenge's rubric number (`challenge_number`), not the sidebar list index. Each entry contains class, MMD, `testcases`, `scores`, and `scoreApplicability`. When the challenge has authored operational testcases, upload sets `scoreApplicability.testcase` true and fills student-safe `testcases` (hidden rows omit I/O). Revisit `GET .../testcases` returns the same shape from persisted rows; attempts graded before OT shipped stay without testcase rows (empty tab). Next upload after ship uses the lit path; prior attempts are not retroactively regraded.

### Parsed submission snapshot
Immutable per-(submission, challenge) capture of rubric-scoped Class and MMD display text as parsed from the student's files at grade time. Result tabs use snapshot text for present items. When a snapshot entry is missing, student-facing assembly (`DisclosureMode.STUDENT`) shows generic placeholders instead of rubric expected labels; lecturer drawer (`DisclosureMode.LECTURER`) still uses the full rubric checklist. Pass/fail flags are unchanged.

### DisclosureMode
Display-only switch on Class/MMD result-tab assembly. `STUDENT` never emits rubric expected names, types, or signatures for missing or wrong members (generic messages such as "Missing variable name or datatype"). `LECTURER` keeps the full rubric checklist. Scoring is unchanged. `JwtAuthHelper.resolveDisclosureMode` returns `LECTURER` when the JWT has the lecturer role and `studentId` is present; otherwise `STUDENT`. Upload `lab_result` is always `STUDENT`.

## Relationships

- A **lab submission** owns many **submission results** (one per rubric element graded). Each student upload for a lab inserts a new attempt row (`MAX(attempt_number)+1`).
- **Submission upload compile** produces on-disk `classes/` trees that reflection grading reads; it runs on `compileExecutor`, not the grading pool.
- Grading compares compiled student classes against a **rubric snapshot**, then writes **submission results**.

### Student lab progress
A per-(student, lab) tracking row. `highest_score` and `best_submission_id` store the student’s **best on-time** lab score (submissions on or before the lab deadline) and must not be overwritten by a late attempt or cleared when extra attempts are pruned. Attempt count and last-submitted timestamps still follow every upload, including late ones. Lecturer **Score** matrix, lab roster **Score**, and related aggregates read that stored on-time highest (with a fallback MAX of remaining on-time `lab_submission` rows). Student dashboard uses latest attempt by design.

### Grade overview
Cross-lab paginated matrix of enrolled students versus labs, showing per-lab highest scores and a total average. Lecturer sorts and exports use server-side ordering; per-lab column sort ranks students by that lab's highest score among rows with a submission (`last_submitted_at` set), matching the displayed cell values. In the lecturer nav this surface is labeled **Score** (formerly **Grading**).

### Bulk Grading
Lecturer-only ephemeral workspace for grading a multi-student Main folder dump against a selected lab without writing submissions, progress, Score, or reports. Flow is parse-then-confirm, then Start Grading with live student progress. Results show Student, ID, Score, Plagiarism (within-batch only), and a Score-style View Submission drawer. Display identity (Student, ID) is parsed from each `IRN_Name` folder name. On drop, a folder is accepted only when its IRN is exactly 10 digits and matches a student enrolled in the system current quarter (`student_code`); invalid folders are skipped with a reason while valid ones still grade. Suspended/inactive enrolled students still pass the membership gate. When no current quarter is set, the Bulk Grading workspace is blocked with a single message (no drop or Start Grading).

### Lab grading folder shape
Bulk Grading layout when mode is **Lab**: `Main` (any name) → `IRN_Name` → `challenge_n` (1..N) → `.mmd` / `.java`. One lab may have many challenges.

### Exam grading folder shape
Bulk Grading layout when mode is **Exam**: `Main` (any name) → `IRN_Name` → `.mmd` / `.java` at the student root. An exam is a lab with exactly one challenge; Exam mode hard-blocks if the selected lab has more than one challenge.

### Term enrollment
Maps an active student to a term (`term_enrollment`). Lecturers create terms by year, add students (manually or by Excel: match **IRN and email** to an existing account), and mark one term as **current**. Students enrolled in the current term can open the dashboard and submit; other active students only see history. Lecturer **User Management** shows **Current Quarter** as that current-term label when the user is enrolled in it (blank otherwise)—the same signal as student **Enrolled Quarter**. Lecturers can **suspend** a student-only account (`is_active=false`); that student cannot log in until restored. Suspended students are omitted from the term roster and grade overview. Lecturer and dual-role accounts cannot be suspended this way.

Lecturer **dashboard overview**, **lab sidebar**, **lab rosters**, and **grade overview** list only **active students enrolled in the current quarter** and **labs in that quarter** (historical quarters are not shown on the dashboard). On the student side, the **submit dashboard** and `GET /api/submissions/my-labs?scope=current` use only the **current quarter** for lab list, stats, and score summaries; **Submission History** (`my-history`, `my-labs` without scope) keeps **all quarters** so a student who retakes (e.g. Q1 failed → Q2) still sees prior-quarter attempts labeled by quarter. Student-only accounts are **hard-deleted** (submissions, enrollments, progress, and related rows) once the current quarter reaches **three quarters after** their earliest enrolled quarter — e.g. first enrolled Q1 2025-2026 → deleted when Q4 2025-2026 becomes current; first enrolled Q3 2025-2026 → deleted when Q2 2026-2027 becomes current. Purge runs on the daily scheduler only (not when the lecturer changes the current quarter).

The lecturer lab roster paginates enrolled students for the lab's term, then LEFT JOINs `student_lab_progress` and submission/challenge data per student.

### Lecturer lab roster
The unique set of enrolled/active students for a lab's term/course. Challenge and overview tables paginate this population; submission and progress data are LEFT JOINed per student afterward.

### Lab deadline
Optional calendar date on a lab, defaulting to the parent term's end date when set at creation. The effective cutoff is 23:59:59 Vietnam time (UTC+7) on that date. Lecturers manage it in Solution Management and may extend it to a later date.

### Lab clone
Deep-copy of a lab's rubric tree and operational testcases into another quarter as a **new** lab row (same name). Source lab, submissions, and progress stay on the original quarter. Deadline, student visibility, and release date use blank-lab defaults on the copy. Lecturers select labs from the outgoing current quarter on New quarter create (`copyLabIds`), or later via Copy lab from the previous-current quarter only (`GET /api/lecturer/labs/clone-sources`, `POST /api/lecturer/labs/clone`).

### Solution import
Lecturer action in Solution Management that merges a solution folder into the **selected lab’s Structure editor draft**. Accepted shapes: lab-root `Name` (any label) → `challenge_n` → `.java` / `.mmd`, or a single `challenge_n` folder. Class/member structure comes from compiled `.java`; relations from `.mmd` when present. Compiler-generated constructors are not imported when the source declares none (ordinary class: implicit public no-arg only; enum and record: any reflected constructor). Authored constructors include explicit class/enum bodies and record component headers (`record Name(...)`). Explicit class no-arg imports with the **default** flag off. Import adds new challenges or replaces a draft challenge matched by folder name `challenge_n` (number = `n`); unmatched draft challenges stay. Replace clears that challenge’s operational testcases in the editor, and **Save Lab Structure** also wipes persisted OT for challenges replaced since the last save. Compile failures skip that challenge and surface compilation error text; successful siblings still apply. Persist only via **Save Lab Structure**. Distinct from student upload and Bulk Grading folder shapes.

### Plagiarism check
Three independent comparisons of one lab submission against other students in the same lab: (1) ordered git commit hashes from the uploaded `.git` must match 100% in the same order; (2) git metadata (config user plus ordered author name/email/timestamp) must match 100%; (3) SHA-256 hashes of `.java` and `.mmd` bytes use Jaccard similarity and flag above 90%. Any firing check marks the pair flagged. Fingerprint signals are snapshotted before the upload response; compare/persist runs off the student wait (typically ~1–3s). Students never see flags.

### Score rounding
Grade percentages persist at two decimal places and display as integers by always rounding **down** (never half-up). A repeating third such as 66.666… is stored as `66.66` and shown as `66`. Plagiarism overlap and completion rates are not scores and do not use this rule.

### Lecturer score cutoff
The rule that only lab submissions with a timestamp on or before the lab's active deadline end count toward lecturer-facing scores and aggregates (roster, grade overview, analytics, exports, challenge tabs). After cutoff the lecturer roster stays frozen on the on-time highest (it does not list a later attempt as the current row). Submissions after cutoff still grade and persist for the student; extending the deadline widens the cutoff so lecturer views recalculate from full submission history.

### Dual-role user
A `user_account` row with both `STUDENT` and `LECTURER` in `user_role`, optionally holding different `student_code` and `teacher_code` values. Login accepts either code; post-login routing defaults to the lecturer dashboard; student routes remain reachable by URL when the JWT includes both roles.

### Admin
An account role with both student and lecturer capabilities. Sign-in lands on the lecturer home, and student pages stay available without a term enrollment. The account uses a lecturer IRN and does not need a student IRN. Lab attempts are graded and shown once, then discarded: they do not change history, progress, roster, class totals, ranking, streak credit, or plagiarism records, even when the account also has Student. Daily login and shop activity can still be recorded. Only an Admin can grant, remove, or delete Admin. Lecturers can still grant Student and Lecturer. Granting or removing Student, Lecturer, or Admin ends that person's current sign-in. The first Admin is created outside the user screen, and the last Admin may be removed.

Wrong-role *page* navigation still sends the user to that default dashboard (session kept). Wrong-role *API* calls keep the session and show **no-access** instead of logging the user out. Lecturer and student are independent roles: holding one does not grant the other.

### Default-deny
API posture where a request is refused unless an explicit path-and-method rule admits the caller's roles. Callers with no usable session receive unauthenticated denial; signed-in callers with the wrong role receive forbidden denial. Forgotten routes do not stay open by default.

### No-access
The SPA screen for a signed-in user whose API call was forbidden. The session stays valid so they can return to their default dashboard. It is not used for wrong-role page URLs (those use the default-dashboard redirect) and not used for missing or expired sessions (those return to login).

### Active user presence
In-process last-seen map keyed by JWT email. The SPA records a heartbeat on `GET /api/presence/count` when the signed-in shell mounts, the route changes, the window gains focus, or the tab becomes visible (no fixed poll interval). Unique emails seen within 30 seconds are the public **Active Users** count. Hidden tab, logout, and tab close send `DELETE /api/presence/leave` so the user drops from the count. Identities are not exposed. Multi-instance deploys count independently. The same request is an event-driven **session revoke** probe: Bearer + failed validity → **401** clears the SPA session; protected APIs and `apiFetch` still reject revoked JWTs on the next call.

### Session revoke
Invalidating a signed-in JWT before natural expiry by bumping `user_account.session_version` (claim `sv`) or deleting the account. Hard delete, suspend, remove-from-current-term, and a save that grants or removes Student, Lecturer, or Admin bump or remove the row so the filter rejects the old token immediately; the SPA presence poll forces logout within seconds.

## Lecturer UI load

### Lecturer tab bootstrap
A single request/response that returns everything a lecturer nav tab needs for **first useful data** after the tab is selected. Designed so a cold tab click needs at most one blocking network round-trip when prefetch has not already completed.

### First useful data
The primary content that makes a lecturer tab usable after click (for example Score’s first grade-overview page, or Solution’s structure editor for the default lab). Secondary drill-downs after that paint are outside the first-useful-data clock.

### Phased structure flush
Deferred structure sync (editor Save and clone insert-only) still flushes at cycle-breaking boundaries: class shells with `outer_class` null plus members, then outer-class updates, then relations. That keeps Hibernate JDBC batching effective over Neon instead of falling back to one statement per RTT when `outer_class` self-FKs make a single unsorted batch.

### Replace-aware structure save
When **Save Lab Structure** follows solution-import challenge replaces (or an equivalent heavy challenge rewrite), those challenges clear persisted operational testcases and rebuild insert-style instead of member-by-member upsert of the old tree. Light edits that are not replaces keep normal upsert semantics.

## Backend tests

### Aspect-root test home
A first-level folder under the backend test source tree that names the kind of check (unit, integration, authorization, regression, or support). Tests in that home use a Java package that starts with the home name, so they are not in the same package as production code.

## Frontend theme

### Design token
A named semantic color role (primary, secondary, success, surface, etc.) whose hex value is defined once in a central theme config and exposed through CSS custom properties and Tailwind semantic classes. Components reference token names, not raw palette utilities or one-off hex literals.

### Theme preference
The user's light or dark mode choice. First visit follows OS `prefers-color-scheme`; an explicit toggle persists in `localStorage` and overrides system preference on later visits. `ThemeContext` applies the `dark` class on `<html>` for the whole app including auth screens.

## Daily streak

### Daily streak
A student header flame that tracks one Vietnam calendar day. The day counts when the student has opened the page, submitted 3 times, and petted the fox 4 times. That completion adds 1 to the streak and `50 + 5 * (streak / 5)` reward points, so the bonus from each block of 5 days stays on later days (day 101 pays 150, not 50). A missed day pauses the streak. Restore continues the saved streak once per calendar month. Points are the currency for the mascot shop: Bear 333, Panda 999, Penguin 1111, Bunny 2222, Cat 3333. Fox is included. A purchase deducts the price in one transaction and equips that mascot. Weekly ranking gifts credit the same point balance.

## Weekly ranking

### Lab prefix
Each lab is **Practice**, **Official**, **Midterm**, or **Final**. Official is the starting value for labs that already exist and for labs a lecturer creates. The lecturer changes it in Solution. A pill shows that word above the lab name on the student lab header, the Solution lab header, and the Score column. Score Total averages on-time highest scores of Official labs only: a missing Official lab counts as 0. **Practice**, **Midterm**, and **Final** labs are omitted from the average while their Score columns stay. When the quarter has no Official labs, Score Total shows the same dash used for a missing number. A cloned lab starts Official. **Midterm** and **Final** labs use a flat student upload folder (`IRN_Name` with `.java` and `.mmd` directly inside, no `challenge_n` folders); grading is unchanged after the server maps files into the single challenge folder. The dashboard average, the at-risk list, the grade a student sees, and weekly ranking do not read the prefix.

### Weekly ranking
A public live contest of active students enrolled in the current quarter. The ranking total is the **sum** of on-time highest scores on student-visible current-quarter labs (unsubmitted labs count as 0), including both Practice and Official labs. That total runs for the whole quarter; it does not reset on Monday. The prize window is one Vietnam week: Monday 00:00:00 through Sunday 23:59:59. Students and lecturers each have a Ranking screen listing rank, name, IRN, total, and this week’s gift. Desktop practice has no ranking.

### Ranking total
The number weekly ranking sorts on: sum of each included lab’s on-time highest score (same cutoff as lecturer Score). Distinct from Score’s **average of Official labs** and from the student dashboard’s latest-attempt grade.

### Weekly ranking gift
Shop points paid once per student per week from the frozen Sunday 23:59:59 Vietnam-time order: rank 1 = 100, 2 = 80, 3 = 60, 4–10 = 40, 11–20 = 20, 21+ = 0. Equal totals take unique ranks by who reached the current total first (earlier last on-time submission that increased the ranking total). Missed payout still uses that Sunday instant, not recovery-time standing.

## Feedback

### Feedback item
A signed-in author's Bug report or Contribution: required type and message, optional `.png`/`.jpg` (stored as WebP), optional `.java`/`.mmd`, plus IRN and display name taken from the account (not typed). Distinct from lecturer analytics Reports. On create, the web/cloud API emails every active Admin account (subject `Feedback OOP - AutoGrader`; body is type, author, and the submitted message). Desktop practice has no Feedback mail.

### Feedback inbox
Lecturer nav screen that lists Feedback items from every author (students and lecturers). Not the analytics Reports page.

### Feedback status
`Open` on submit; a lecturer may mark `Resolved` or set the item back to `Open`. A lecturer may send a short reply on a **Resolved** item; that text appears in the author’s student notification bell (mark-read keeps it listed; forever-hide clears that reply snapshot for the author via `author_reply_cleared_at` without deleting the ticket). A lecturer may delete a **Resolved** item from the inbox: if a reply exists, the row is soft-archived (hidden from the inbox; the author still sees an uncleared reply); if there is no reply, the row and attachments are hard-deleted. Reload and logout do not delete feedback tickets. A later lecturer save on the same ticket (new `response_at`) can notify the author again after a clear.

## AI Learning Assistant

### AI Learning Assistant
Optional Gemini-powered Conceptual guidance on a student’s own graded submission. Advisory only: the official grading engine remains the sole score authority. Distinct from lecturer Reports’ placeholder “AI Summary” and from Bug/Contribution Feedback items.

### Conceptual hint
The single allowed hint depth for the AI Learning Assistant: Socratic questions and concept explanations about fields, methods, or constructors (MVP), without naming missing identifiers, signatures, reference code, or hidden tests. Not a progressive Level 1–3 ladder.

### Student Gemini BYOK
Bring Your Own Key: each student imports their own Gemini API key into the cloud API. The key is encrypted at rest (`ai_student_credential`), never logged in plaintext, and never shared across students. Hint requests decrypt that student’s key on the server.

### AI token budget
Per-student Gemini usage counter (`tokens_used` / `token_budget`). Alerts fire once at 50% and 80%; new Gemini calls stop at 90% with an exhausted notice until the student replaces the key or the budget is raised.

## Student notifications

### Student notification (computed)
A web-only bell item built client-side from current labs (deadline countdown/expired, no-submit) and feedback replies. Bodies are not stored as inbox rows. Desktop omits the bell.

### Notification read receipt
A durable per-student key for a computed notification the student marked read. Survives logout and re-login; the row can stay listed as read until dismissed.

### Notification dismiss
A durable per-student key that permanently hides that computed notification from the student’s bell, even if the underlying condition still holds. Applies only to items already read (per-item or Clear all read).

## Desktop local mode

### Local student desktop mode
A Windows-portable student practice grader: one install folder, thin Rust + WebView2 practice host EXE (or `.bat` fallback; no self-contained .NET runtime), bundled portable JDK under `runtime/jdk` for offline use, and local backend `desktop` profile. No login, no sync with production scores, and no plagiarism. Uses the same student dashboard UX as the web app for upload and result tabs; history and attempt numbers are machine-local only. Streak, daily missions, points, and the mascot shop are web/cloud only. Practice can pull equipped/owned mascot ids with a dedicated mascot-read practice token pasted from the web avatar menu; Java stores that snapshot locally and scores still never leave the PC. Students obtain the runtime folder from **Download practice folder** on the web submit dashboard (current quarter; streams a prebuilt zip) or from lecturer/IT assembly; rubrics arrive separately as packs from lecturers. Each attempt stores the rubric **pack version** that graded it.

### Mascot practice token
A dedicated JWT (`typ=mascot_practice`) a student copies from the web avatar menu (**Copy Mascot Code**) and pastes into desktop practice. One successful snapshot GET consumes it (`used_at`). **New Mascot Code** replaces `jti`; desktops that imported the old code show Fox after they re-read snapshot. It authorizes only `GET /api/students/mascot-snapshot` (`MASCOT_READ`). It is not a session JWT: no roles, no `sv`, 90-day TTL, one live `jti` per student. Password change, reset, suspend, or delete revokes it. Desktop Java, not the SPA, calls production.

### Local lecturer offline bulk grading
A separate Windows lecturer distribution (not shared with student practice) whose job is full-parity Bulk Grading without internet: same Lab/Exam parse → confirm → grade → results/plagiarism/drawer flow, including 10-digit IRN and current-term enrollment gates. Profile `desktop-lecturer` on port **18003** (`docs/DESKTOP_LECTURER_DIST.md`). Labs come from the same signed practice `.agpack` packs; current-term enrolled IRNs come from a separate roster import (website CSV/Excel download → offline replace-import into local H2 enrollments). Pack and roster imports are independent: the last roster IRN set is kept under `data/offline-roster-irns.json` and re-applied after pack wipe/import. Without a usable imported roster (at least one 10-digit IRN), Bulk Grading is blocked. The offline UI may grade up to four students in parallel (web Bulk stays one-at-a-time); scores still come from the same `/bulk-grade` engine. On the website Grading page, lecturers can download the offline Bulk folder via a public release URL (same browser-download pill UX as student Practice folder). The last finished batch is stored under `data/bulk-last-batch.json` until a new run or explicit clear; lecturers can export that batch to CSV and Excel (no PDF). Results do not sync to website Score, roster, submissions, or reports.

### Rubric pack
Signed, encrypted `.agpack` files in the install `rubric/` folder. **Required names:** `Rubric_{yearLabel}_Q{n}.agpack` (quarter; wipes all labs on restart) and `Rubric_{labName}.agpack` (single lab; adds or replaces by name). UI term import also deletes leftover lab pack files so the quarter pack alone defines the lab set. UI lab import prompts to confirm when a same-name lab already exists (different id); same-id updates and manual `rubric/` copies apply without that prompt. Cross-quarter lab packs are allowed. Lab names are at most 50 characters and may not use Windows-illegal filename characters. Lecturers export from Term Management or Solution Management; students import via **Import rubric pack** (blocking **Okay** closes and relaunches the app) or copy files manually then restart. Deleting every pack from `rubric/` and restarting wipes local practice labs/DB (empty sidebar). Web **Download practice folder** streams a prebuilt runtime-only zip (empty `rubric/` inside); teachers distribute packs. Invalid packs are rejected with a specific reason (not a generic busy message); failed optional lab packs at startup are skipped if the quarter pack loaded. If multiple quarter packs are present, newest-by-mtime wins. Status: `GET /api/desktop/status` (UI checks once at start). Legacy `{uuid}.term.agpack` / `{uuid}.lab.agpack` names are rejected.

### Eager pack materialization
Desktop practice completes heavy pack-to-local-DB work during the import (pre-close) step so the next double-click can open a ready labs/dashboard quickly. The next launch still applies pack presence rules; it should not redo expensive materialization when import already finished.

## API abuse guard

### Global API burst guard
Server-side short-window limit on API request volume. Reads (GET/HEAD) and writes (POST/PUT/PATCH/DELETE) have separate counters per configured window for one identity key. A screen that fires many GETs for one action spends only the read budget. Authenticated traffic is keyed by user email (JWT principal); anonymous traffic by client IP. All roles share the same budgets. Presence heartbeat/leave, infra paths, and intentional lecturer bulk POSTs (`bulk-grade`, testcase dry-run, lab clone, term student import, user bulk create) are not counted — those routes still require JWT authorization. Over-limit calls receive HTTP 429 and do not run protected work. Web/cloud only — not the desktop practice profile.

### Rate-limit jail
SPA screen shown after a burst-guard 429. Explains what the user did and what to do next, holds them for 5 seconds, then returns them to the location they were on when jailed.

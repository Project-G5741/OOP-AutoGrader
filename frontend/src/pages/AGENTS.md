# Pages

## Purpose

Screen-level containers: authentication, role dashboards, and in-dashboard section switching.

## Ownership

| File | Role |
|---|---|
| `Login.jsx` | Thin wrapper → `LoginUI.jsx` |
| `LoginUI.jsx` | Balanced 50/50 unified two-column Corporate EdTech card (left borderless tint hero pane with `oop-stage.json` Lottie + 3 feature pills; right form pane with `AppLogo`, IRN + password, Google OAuth, forgot-password entry; zero nested borders, zero gradients). On Web during an active major holiday, `LoginUI` renders holiday-specific kicker badge, pop-up corner ornaments (`LoginCardHolidayDecor`), logo accessory (`LogoHolidayAccessory`), and Login-scoped accent tokens while `SessionHolidayEffects` runs ambient animations across the session |
| `ForgotPasswordUI.jsx` | Request reset link by school email |
| `ResetPasswordUI.jsx` | Set new password from `?resetToken=` query param |
| `FirstTimeSetupUI.jsx` | New Google user: set IRN + password via `/api/auth/google/upsert`. Set Password uses `PasswordStrengthField` (strength meter + rule checks); submit still follows `getFirstTimeSetupErrors` (6–100 characters) |
| `LecturerDashboard.jsx` | Lecturer shell: `activeNav` section switching |
| `Reports.jsx` | Lecturer reports page (`/api/analytics/dashboard`; borderless header + `ReportsPanel` `StageCard3D` grid) |
| `FeedbackInbox.jsx` | Lecturer Feedback inbox with flat segmented filter & left-accent student reply callout (not analytics Reports) |
| `BlitzQuestionBank.jsx` | Lecturer/Admin OOP Blitz question bank manager: procedural pool stats (`15,000+` variants), custom CRUD (`BUG` line picker / 4-choice editor), active toggle, and bulk JSON import (`POST /api/lecturer/oop-blitz/questions/import`) |
| `StudentDashboard.jsx` | Student shell: `NavBar` (Home, History, Ranking) with web **Practice folder** download on the bar’s trailing edge; lab sidebar, upload, stats; Operation Test when OT applies. Web: header Blitz pill opens `OopBlitzModal` (learns-to-unlock 1–3 rewarded runs/day + unlimited `0`-pt Practice), Gacha button and points open the cosmic summon modal and mascot shop; equipped [page-mascot](https://koboyo.com/page-mascot) (`GET /api/students/streak` `equipped` wins; legacy gacha `localStorage` keys are purged on load; when an owned Mythic `canMove` mascot is equipped, `MythicScreenPetOverlay` roams the viewport unless pinned to the header); `GET /api/students/mascots/list` on mount loads owned ids into memory for gacha anti-dupe. Header speech: pet lines come from `StudentFoxMascot` using the painted `mascotId`; score lines are `{ text, type, mascotId }` from `equippedMascotRef`. Avatar menu **Copy Mascot Code** / **New Mascot Code** mint a one-import mascot-only token. Desktop: paints equipped mascot from `GET /api/desktop/mascot/snapshot` (fox until imported); header **Import mascot** pastes that code; no flame, points, shop, OOP Blitz, or streak APIs |
| `StudentRankingPage.jsx` | Student Ranking board (`GET /api/students/ranking/current`; renders single-level `RankingBoard` card directly) |
| `StudentHistory.jsx` | Thin wrapper → `StudentHistoryPage.jsx` |
| `NoAccessPage.jsx` | Signed-in landing for gated API 403 (`StageCard3D` + `empty-orbit.json` Lottie) |
| `RateLimitedPage.jsx` | Burst-guard 429 jail: `StageCard3D` + animated SVG countdown progress ring, hold then return to prior location |
| `MaintenancePage.jsx` | Full-site lock when `VITE_MAINTENANCE_MODE` (or `NEXT_PUBLIC_MAINTENANCE_MODE`) is truthy; split architectural 3D hero (`/maintenance/maintenance-hero.jpg`, zero gradients); no sign-in button. Lecturers open `/staff` (not linked on the page) |
| `UserManagement.jsx` | User CRUD (live API) |
| `TermManagement.jsx` | Lecturer term year create, optional copy labs from current quarter, sync labs into selected quarter (from all other quarters), current-term flag, student enrollment, Excel import, email current-quarter roster |
| `SubmissionManagement.jsx` | Solution/lab structure + operational testcase authoring (`SolutionManagement.jsx` → `/api/lecturer/labs`; Copy lab from previous current quarter) |
| `HolidayManagement.jsx` | **Admin**-only **Holidays** nav tab (`/lecturer-holidays`): **Default** row (`forceDefault` theme backdrop), automatic 10-day pre-holiday windows, early activation (`Enable now` or `earlyStartDate` → `endDate` via `DatePicker`) with automatic expiration once `todayIso > endDate`. UI copy is English. |
| `GachaManagement.jsx` | **Admin**-only **Gacha** nav tab (`/lecturer-gacha`): unified Gacha command center merging **Players & Inventory** (crystals, roll tickets, points, `Crystal Wheel` / `Egg Smash` pity editors, single/bulk currency + pet distribution, and full per-user pet CRUD) with **Drop Rates & Pity** (`DropRateManagement.jsx`, reachable directly via `?tab=rates`) |
| `DropRateManagement.jsx` | Sub-panel inside `GachaManagement.jsx`: configure and reset item drop rates & pity thresholds for `Crystal Wheel` (Gacha) and `Egg Smash` |

## Local Contracts

### Top-level navigation (URL routes)

`App.jsx` gates by stored user roles (`localStorage` via `readStoredUser`) and React Router paths:

| Path | Role required | Screen |
|---|---|---|
| `/` | — | Login (redirects if already signed in) |
| `/lecturer-dashboard` | LECTURER or ADMIN | Lecturer grading overview |
| `/lecturer-grading` | LECTURER or ADMIN | Grade overview matrix |
| `/lecturer-users` | LECTURER or ADMIN | User Management |
| `/lecturer-terms` | LECTURER or ADMIN | Term management (year, current term, enroll students) |
| `/lecturer-solution` | LECTURER or ADMIN | Solution Management |
| `/lecturer-report` | LECTURER or ADMIN | Reports |
| `/lecturer-feedback` | LECTURER or ADMIN | Feedback inbox |
| `/lecturer-ranking` | LECTURER or ADMIN | Weekly ranking board |
| `/lecturer-blitz-bank` | LECTURER or ADMIN | OOP Blitz custom question bank & procedural stats |
| `/lecturer-holidays` | ADMIN | Holiday early activation & auto-expiration schedule |
| `/lecturer-gacha` | ADMIN | Unified Gacha management (`Players & Inventory` + `Drop Rates & Pity`; `/lecturer-drop-rates` and `/lecturer-pets` redirect here) |
| `/student-dashboard` | STUDENT or ADMIN | Student main. Admin requests `GET /api/labs/list?scope=student` (student-visible labs, no saved stats, no enrollment row) |
| `/student-history` | STUDENT or ADMIN | Student history |
| `/student-ranking` | STUDENT or ADMIN | Weekly ranking board (web only; empty rows when out of term) |
| `/no-access` | any signed-in user | API 403 landing (not a role-gate substitute for URLs) |
| `/rate-limited` | any (incl. anonymous auth hammer) | API 429 jail; auto-return after cool-down (session kept) |
| `/staff` | — | Hidden lecturer login during maintenance; otherwise redirects to `/` or the signed-in dashboard |

When `isWebMaintenanceMode()` is true (`App.jsx`), anonymous users and students stay on `MaintenancePage` (no login control on that screen). Lecturers open **`/staff`** for the normal login form; student-only attempts there are rejected and do not persist. A stored **LECTURER** session mounts the app. Student-only sessions are **kicked**: `clearAuthSession`, presence leave. Dual-role lecturers who open student URLs are sent to `/lecturer-dashboard`. Desktop practice is excluded. When the flag is off, `/staff` redirects to `/` (or the signed-in dashboard).

Dual-role users and Admin land on `/lecturer-dashboard` after login; student routes remain reachable by URL. Admin opens the student area from the account menu, which waits out the 5 seconds after that sign-in before navigating. Wrong-role access redirects to the user's default dashboard. Active students not in the current term land on `/student-history` and cannot open the submit dashboard. An Admin is treated as in the current quarter without an enrollment row.

### Lecturer in-dashboard sections (`activeNav`)

| Value | Renders | API |
|---|---|---|
| `dashboard` | Grading overview, challenge tabs, `SubmissionTable`, export drawers. Overview cards open `OverviewDetailDialog` from the overview payload | First paint: `GET /api/lecturer/bootstrap/dashboard` (fresh overview). Secondary: labs list, `/api/labs/{id}/statistics`, submissions, plagiarism flags |
| `score` | Cross-lab `GradeOverviewTable` + Export + row-click submission history | First paint: `GET /api/lecturer/bootstrap/score`. Sort/search/page: `GET /api/lecturer/grade-overview` |
| `ranking` | Live weekly `RankingBoard` | First paint: `GET /api/lecturer/bootstrap/ranking` |
| `grading` | Bulk grading (`BulkGradingPanel`) | First paint: `GET /api/lecturer/bootstrap/grading` (labs list); panel also loads `GET /api/lecturer/bulk-grading/current-term-student-irns` |
| `users` | `UserManagement` | First paint: `GET /api/lecturer/bootstrap/users` (full account list — client search/stats; not paged like Score) |
| `terms` | `TermManagement` | First paint: `GET /api/lecturer/bootstrap/quarters`; roster secondary |
| `projects` | `SolutionManagement` | First paint: `GET /api/lecturer/bootstrap/solution` (lookups + labs + default structure); loading copy **Loading data...** |
| `reports` | `Reports.jsx` | First paint: `GET /api/lecturer/bootstrap/reports` (fresh analytics; at-risk labs deduped per lab) |
| `feedback` | `FeedbackInbox.jsx` | `GET /api/lecturer/feedback/list`; detail/status/files/reply on select; `DELETE /{id}` for Resolved (soft-archive if reply) |
| `blitzBank` | `BlitzQuestionBank.jsx` | `GET /api/lecturer/oop-blitz/questions`, `POST`, `PUT /{id}`, `PATCH /{id}/active`, `DELETE /{id}`, `POST /import` |
| `holidays` | `HolidayManagement.jsx` (**Admin** only) | `GET /api/auth/holiday-config`, `PUT /api/lecturer/holiday-config` + `localStorage` sync |
| `gacha` | `GachaManagement.jsx` (**Admin** only) | `Players & Inventory`: `GET /api/lecturer/admin-mascots/users`, `PUT /api/lecturer/admin-mascots/users/{userId}/resources`, `POST /api/lecturer/admin-mascots/users/{userId}/pets`, `POST /api/lecturer/admin-mascots/bulk-grant`, `PUT /api/lecturer/admin-mascots/users/{userId}/pets/{mascotId}`, `PUT /api/lecturer/admin-mascots/users/{userId}/equipped`, `DELETE /api/lecturer/admin-mascots/users/{userId}/pets/{mascotId}`. `Drop Rates & Pity` (`?tab=rates` → `DropRateManagement.jsx`): `GET /api/lecturer/drop-rates/config`, `PUT /api/lecturer/drop-rates/gacha`, `POST /api/lecturer/drop-rates/gacha/reset`, `PUT /api/lecturer/drop-rates/egg-smash`, `POST /api/lecturer/drop-rates/egg-smash/reset` |

Tab bootstrap: `frontend/src/utils/lecturerBootstrapStore.js` — `{ fresh: true }` on each tab open (survives route remount; in-flight dedupe only). No idle/hover prefetch.

### Student navigation (`NavBar`)

Same bar and buttons as the lecturer shell, on its own row under the header. Student items align to the start (`navAlign="start"`) and stay visible without a hamburger (`navCollapse={false}`). Web builds pass `navTrailing` with **Practice folder** (desktop practice zip download). `StudentDashboard` passes `navItems`. The avatar menu does not repeat these links (`hideSectionLinks`).

| Item | Route | Shown when |
|---|---|---|
| Home | `/student-dashboard` | Enrolled in the current quarter |
| History | `/student-history` | Always |
| Ranking | `/student-ranking` | Web, and enrolled in the current quarter |

### Student in-dashboard sections

| State | Renders | API |
|---|---|---|
| `showHistory === false` | Main dashboard (left lab list + right upload/stats/results). Header shows **Enrolled Quarter:** from `GET /api/students/term-access` `quarterName` | Full-page spinner waits only for `GET /api/labs/list` (`inCurrentTerm`). That payload includes per-lab `challenges` and `totalSubmissions` / `latestSubmission`, so Challenges and stats populate without follow-up `.../challenges/list` or `/stats` unless those fields are missing. Also `GET /api/submissions/my-labs?scope=current` for notifications; **after upload, challenges/stats/my-labs are not refetched for that lab** — scores and attempt counts come from the upload payload. **Current Grade** and challenge scores + class/MMD detail only after upload in session; success **Toast** on grading complete; when `lab_result` reports a compile error, a stacked **Compilation Error** error toast plus Declaration **DangerAlert**. Admin uploads (`persisted: false`) show MMD, Declaration, and Operation Test from that `lab_result` and do not GET `/class`, `/mmd`, or `/testcases` |
| `showHistory === true` | `StudentHistoryPage` | Live `my-history` + `my-labs` (all quarters, `termLabel` on each lab/submission) |
| `view === 'ranking'` | `StudentRankingPage` | `GET /api/students/ranking/current` (web). Top 20, 10 per page; **Your ranking** under the table. Out-of-term: empty rows |

### Header commands (`Header.jsx` → `onCommand`)

Shared: `home` (logo), `history`, `ranking`, `changePassword` (opens `ChangePasswordModal`). Student web shell also sends `copyMascotPracticeToken` / `regenerateMascotPracticeToken` (below Change Password; regenerate confirms first). Lecturer shell hides **History** and **Ranking** in the avatar menu (`hideHistory`; `hideRanking` default true — lecturers use NavBar Ranking) and keeps **Home** there. Student shell sets `hideSectionLinks`, so Home, History, and Ranking are only in `NavBar`. Logo still uses `hideHome` when the student is out of term (opens History). Desktop practice build replaces the profile/account menu with a direct **Exit** button and omits Ranking from the nav. On web, **Logout** is the last account-menu item, under Change Password, and the student header shop button shows the point balance and opens the mascot shop.

### API endpoints used from pages

| Endpoint | Page |
|---|---|
| `POST /api/auth/login` | `LoginUI.jsx` |
| `POST /api/auth/forgot-password` | `ForgotPasswordUI.jsx` |
| `POST /api/auth/reset-password` | `ResetPasswordUI.jsx` |
| `POST /api/auth/google` | `LoginUI.jsx` |
| `POST /api/auth/google/upsert` | `FirstTimeSetupUI.jsx` |
| `GET /api/users/getAllUser` | `UserManagement.jsx` |
| `POST /api/users/addUser` | `UserManagement.jsx` |
| `PUT /api/users/updateUser/{id}` | `UserManagement.jsx` — body: `roleNames`, `studentCode`, `teacherCode`, optional `password` |
| `DELETE /api/users/deleteUser/{id}` | `UserManagement.jsx` |
| `POST /api/users/{id}/suspend` | `UserManagement.jsx`, `TermManagement.jsx` — student-only; blocks login |
| `POST /api/users/{id}/unsuspend` | `UserManagement.jsx`, `TermManagement.jsx` — restores login |
| `GET /api/labs/list` | `StudentDashboard.jsx` (student JWT; current-term labs only, with embedded challenges + attempt stats; skipped when out of term) |
| `GET /api/students/term-access` | `StudentDashboard.jsx` |
| `GET /api/students/ranking/current` | `StudentRankingPage.jsx` |
| `GET /api/lecturer/bootstrap/ranking` | `LecturerDashboard.jsx` (`activeNav === 'ranking'`) |
| `POST /api/students/mascot-practice-token` | `StudentDashboard.jsx` — copy unused mascot code (409 if already imported) |
| `POST /api/students/mascot-practice-token/regenerate` | `StudentDashboard.jsx` — replace that code; desktops that imported the old `jti` show fox |
| `GET /api/desktop/mascot/snapshot` | `StudentDashboard.jsx` (desktop) — last pulled equipped/owned ids |
| `POST /api/desktop/mascot/sync` | `DesktopMascotImport.jsx` — body `{ token }` |
| `GET /api/students/mascots/list` | `MascotShop.jsx` |
| `POST /api/students/streak/gacha-spend` | `StudentDashboard.jsx` — body `{ count }` 1–10; spends `gachaTickets` from `GET /api/students/streak` |
| `POST /api/students/streak/egg-smash` | `EggSmashPanel.jsx` (inside `MascotGachaModal.jsx`) — body `{ picks }` (3 distinct indices `0..8`); spends 1000 points and settles 9-egg Crystal/point outcomes in PostgreSQL |
| `POST /api/students/streak/crystals/exchange` | `MascotShop.jsx` — body `{ count }` 1–99; spends crystals and adds 4000 points each |
| `POST /api/students/streak/crystals/grant` | `StudentDashboard.jsx` — body `{ count }` 1–10; credits crystals |
| `POST /api/students/streak/crystals/spend` | `StudentDashboard.jsx` — body `{ count }` 1–99; spends crystals when a legendary mascot is paid with crystals |
| `GET /api/students/oop-blitz/status` | `StudentDashboard.jsx`, `OopBlitzModal.jsx` — daily runs, 250-pt cap, today best, and active session info |
| `POST /api/students/oop-blitz/start` | `OopBlitzModal.jsx` — starts or resumes an 8-question OOP Blitz match (`{ mode }`) |
| `POST /api/students/oop-blitz/answer` | `OopBlitzModal.jsx` — submits `{ sessionId, questionIndex, selectedIndex }` and returns explanation + next question or summary |
| `POST /api/students/oop-blitz/abandon` | `OopBlitzModal.jsx` — expires an active OOP Blitz session (`{ sessionId }`) |
| `GET /api/lecturer/oop-blitz/questions` | `BlitzQuestionBank.jsx` — procedural pool stats + custom DB questions |
| `POST /api/lecturer/oop-blitz/questions` | `BlitzQuestionBank.jsx` — creates a custom OOP Blitz question |
| `PUT /api/lecturer/oop-blitz/questions/{id}` | `BlitzQuestionBank.jsx` — updates a custom OOP Blitz question |
| `PATCH /api/lecturer/oop-blitz/questions/{id}/active` | `BlitzQuestionBank.jsx` — enables/disables a custom question (`{ active }`) |
| `DELETE /api/lecturer/oop-blitz/questions/{id}` | `BlitzQuestionBank.jsx` — deletes a custom OOP Blitz question |
| `POST /api/lecturer/oop-blitz/questions/import` | `BlitzQuestionBank.jsx` — bulk JSON import (`<= 500` items) |
| `POST /api/students/mascots/{id}/purchase` | `MascotShop.jsx` — deducts points and equips in one transaction |
| `POST /api/students/mascots/{id}/equip` | `MascotShop.jsx` |
| `GET /api/lecturer/admin-mascots/users` | `GachaManagement.jsx` — batched user wallet, pity, and owned/equipped pet roster |
| `PUT /api/lecturer/admin-mascots/users/{userId}/resources` | `GachaManagement.jsx` — set user `crystals`, `gachaTickets`, `points`, `gachaPityCount`, and `eggSmashPity` |
| `POST /api/lecturer/admin-mascots/users/{userId}/pets` | `GachaManagement.jsx` — grant one or more pets to a user |
| `POST /api/lecturer/admin-mascots/bulk-grant` | `GachaManagement.jsx` — single/bulk currency (`+/-` crystals, tickets, points) and pet distribution |
| `PUT /api/lecturer/admin-mascots/users/{userId}/pets/{mascotId}` | `GachaManagement.jsx` — swap pet, update `pricePaid`, or toggle equipped |
| `PUT /api/lecturer/admin-mascots/users/{userId}/equipped` | `GachaManagement.jsx` — equip owned pet or reset to starter `fox` |
| `DELETE /api/lecturer/admin-mascots/users/{userId}/pets/{mascotId}` | `GachaManagement.jsx` — remove owned pet (resets `equipped_mascot` to `fox` if worn) |
| `GET /api/lecturer/terms/list` | `TermManagement.jsx` |
| `GET /api/lecturer/terms/{termId}/roster` | `TermManagement.jsx` — enrolled + available students |
| `POST /api/lecturer/terms/{termId}/students/import` | `TermManagement.jsx` — body `{ rows: [{ studentCode, email, fullName }] }` parsed from Excel; warning popup + **Show details** uses `notFoundStudents` and `alreadyInTermStudents` |
| `POST /api/lecturer/terms/mail` | `TermManagement.jsx` — **Email quarter** on the Quarters page; body `{ subject, body }`; one email per active student enrolled in the current quarter, plus every active Admin |
| `DELETE /api/lecturer/terms/{termId}` | `TermManagement.jsx` — delete non-current quarter (must have no labs) |
| `GET /api/lecturer/labs/clone-sources` | `SolutionManagement.jsx` — previous-current quarter labs for Copy lab |
| `POST /api/lecturer/labs/clone` | `SolutionManagement.jsx` — body `{ sourceLabIds, targetTermId }` deep-copies rubric + OT |
| `GET /api/lecturer/terms/{termId}/sync-labs` | `TermManagement.jsx` — labs from other quarters not already present in the selected quarter by name (with `termLabel`) |
| `POST /api/lecturer/terms/{termId}/sync-labs` | `TermManagement.jsx` — body `{ sourceLabIds }` deep-copies into selected quarter |
| `GET /api/labs/{labId}/challenges/list` | `StudentDashboard.jsx` (principal-scoped; no client `studentId`) |
| `GET /api/labs/{labId}/stats` | `StudentDashboard.jsx` (`studentId` query only when `user.id` is set) |
| `GET /api/labs/{labId}/challenges/{id}/class` | `StudentDashboard.jsx` (optional `studentId`; required for thin post-upload sidecar on desktop) |
| `GET /api/labs/{labId}/challenges/{id}/mmd` | `StudentDashboard.jsx` (same as `/class`) |
| `GET /api/labs/{labId}/challenges/{id}/testcases` | `StudentDashboard.jsx` (same as `/class`) |
| `GET /api/lecturer/overview` | `LecturerDashboard.jsx` |
| `GET /api/lecturer/grade-overview` | `LecturerDashboard.jsx` (`activeNav === 'grading'`) |
| `GET /api/labs/{labId}/statistics` | `LecturerDashboard.jsx` |
| `GET /api/labs/{labId}/submissions` | `LecturerDashboard.jsx` |
| `GET /api/labs/{labId}/students/{studentId}/attempts` | `LecturerDashboard.jsx` |
| `GET /api/labs/{labId}/challenges/{challengeId}/students` | `LecturerDashboard.jsx` |
| `GET /api/labs/{labId}/challenges/{challengeId}/class?studentId=` | `LecturerDashboard.jsx` (drawer) |
| `GET /api/labs/{labId}/challenges/{challengeId}/mmd?studentId=` | `LecturerDashboard.jsx` (drawer) |
| `GET /api/analytics/student/{studentId}` | `LecturerDashboard.jsx` (Grading tab row selection) |
| `PATCH /api/lecturer/labs/{labId}/deadline` | `SolutionManagement.jsx` — **Save deadline** / **Clear deadline** for the selected lab (date picker does not persist until Save) |
| `PATCH /api/lecturer/labs/{labId}/student-access` | `SolutionManagement.jsx` — **Visible to students** toggle and **Save access** |
| `PATCH /api/lecturer/labs/{labId}/prefix` | `SolutionManagement.jsx` — layout combobox in `SolutionImportPanel` (scheduling card right column); PATCH when layout changes. Official counts in Score Total; Practice, Midterm, and Final stay Score columns and are left out of Total |
| `POST /api/lecturer/labs/{labId}/solution-import` | `SolutionManagement.jsx` — multipart solution folder → draft merge by `challengeNumber` (`solutionFolderParse.js`); no persist until **Save Lab Structure**; replaced challenge ids sent as `replacedChallengeIds` on structure PUT (server wipes OT + rebuilds those challenges) |
| `POST /api/feedback/create` | `FeedbackForm.jsx` (AppShell FAB) |
| `GET /api/lecturer/feedback/list` | `FeedbackInbox.jsx` |
| `GET /api/lecturer/feedback/{id}` | `FeedbackInbox.jsx` |
| `GET /api/lecturer/feedback/{id}/attachments/{attachmentId}` | `FeedbackInbox.jsx` |
| `PATCH /api/lecturer/feedback/{id}/status` | `FeedbackInbox.jsx` |
| `PATCH /api/lecturer/feedback/{id}/response` | `FeedbackInbox.jsx` — short reply on Resolved; student notification |
| `GET /api/feedback/replies` | `StudentNotificationBell.jsx` |
| `GET /api/students/notification-reads/list` | `StudentNotificationBell.jsx` — durable read keys |
| `POST /api/students/notification-reads/mark` | `StudentNotificationBell.jsx` — mark one key read |
| `GET /api/students/notification-reads/dismissed/list` | `StudentNotificationBell.jsx` — durable dismiss keys |
| `POST /api/students/notification-reads/dismiss` | `StudentNotificationBell.jsx` — dismiss one read key |
| `POST /api/students/notification-reads/dismiss/batch` | `StudentNotificationBell.jsx` — Clear all read |
| `DELETE /api/lecturer/feedback/{id}` | `FeedbackInbox.jsx` — Resolved only; soft-archives when a reply exists, else hard-deletes |

Upload (`POST /api/submissions/{labId}/{attemptNumber}/upload`) is called from `DropZone.jsx`, not directly from pages.

## Work Guidance

- Pages compose `AppShell` (layout), child components, and local state
- `LoginUI.jsx` shows field validation after a Sign In attempt or after a field loses focus (`touchedFields`); auth API failures use `readFriendlyAuthError` from `frontend/src/utils/apiError.js` (never raw backend `detail` text). Google 403 opens first-time setup; Google 423 is inactive and stays on the login form.
- `ForgotPasswordUI.jsx`, `ResetPasswordUI.jsx`, and `FirstTimeSetupUI.jsx` use touched-field gating (inline errors after blur) like `LoginUI.jsx`; login and forgot/reset also set errors on submit attempt
- Persist actions (users, terms, lab structure, testcases, deadline, student access, change password, first-time setup, forgot/reset password) show a shared **Toast** via `useToast()`: success (`Saved successfully.` or a specific save line) or fail (friendly `toFriendlyError`). Do not use `window.alert` / `window.confirm` for these — destructive deletes use an in-app confirm dialog (`ModalOverlay`, same pattern as Users delete). Solution Management lab switch with unsaved structure uses that in-app confirm; **OK** drops the draft (including an unsaved lab name in the sidebar) and the next open of that lab shows the last saved structure.
- `UserManagement.jsx` normalizes backend field names (`fullName`/`fullname`, `studentCode`/`irn`); Add/Edit modal shows field errors only after blur or save attempt. Lecturer or Admin collects a lecturer IRN. Student IRN is hidden when Admin is selected. Only an Admin can check or clear Admin; a lecturer sees Admin locked on. An Admin edit may clear every role. A lecturer cannot delete an account that has Admin. Delete confirmation stays open while `DELETE /api/users/deleteUser/{id}` runs: spinner on the trash icon and Delete button, Cancel/backdrop locked, then close on success (error keeps the dialog so the lecturer can retry)
- When replacing mock data, update the relevant page and its child component docs
- Student history: `GET /api/submissions/my-history` and `GET /api/submissions/my-labs` via `StudentHistoryPage.jsx`
- Term Excel import: `frontend/src/utils/studentImport.js` finds Student ID / IRN / IRD, Email, and optional Fullname columns anywhere in the sheet; Terms drop zone accepts drag/drop or click; `isSpreadsheetFile` lives in that util; import results that skip unknown students keep a **Details** list on the Terms page
- Lecturer suspend/restore: `POST /api/users/{id}/suspend` and `POST /api/users/{id}/unsuspend` from `UserManagement.jsx` (student-only row action) and `TermManagement.jsx` roster
- Row double-click edit (`handleRowDoubleClickEdit`): double-clicking a row in `UserTable.jsx` (`UserManagement.jsx`), `GachaManagement.jsx` (player table rows and owned-pet rows in the Manage modal), or `BlitzQuestionBank.jsx` opens its edit/manage state

## Verification

- Manual role-based navigation after login
- Lecturer user CRUD round-trip
- Student lab sidebar list populated from API; click selects the lab for upload/results
- Lecturer Terms: create year + term, set current, **Sync labs** into the selected quarter from any other quarter, enroll/remove students, import Excel by IRN or email (drag/drop or click); import warnings open a popup with **Show details** (not in system vs already enrolled); search available and enrolled rosters; suspend/restore student-only accounts from the roster; **Email quarter** (page header and current-quarter toolbar) sends subject+body to current-quarter student emails and every active Admin
- Lecturer Users: suspend/restore student-only accounts; suspended students cannot log in. Delete User keeps the confirm dialog open with a spinner until the server finishes
- Lecturer Solution Management: pick a lab in Structure, choose a date in the Flatpickr calendar (`DatePicker`), click **Save deadline** (or **Clear deadline**); requires backend CORS `PATCH`.

## Child DOX Index

No child docs. Component details live under `src/components/*/AGENTS.md`.

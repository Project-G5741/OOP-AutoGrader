# Frontend

## Purpose

React 18 + Vite 7 SPA for the OOP AutoGrader: Google/IRN login, role-based dashboards (lecturer and student), user management, and lab submission upload.

## Ownership

- Dev server: port `5173` (`vite.config.js`)
- Build output: `dist/` (gitignored)
- Deployment: Vercel — see `DEPLOY_VERCEL.md`

## Local Contracts

### Stack

- React 18, Vite 7, Tailwind CSS 3 (`darkMode: 'class'`)
- `react-router-dom` installed; `App.jsx` uses URL routes with role guards (`RequireRole`)
- `@react-oauth/google` for Google sign-in
- Combined icons: `lucide-react` (compact controls, chevrons, action buttons) + `@phosphor-icons/react` Duotone/Fill (KPI wells, leaderboard podiums, notifications, report pillars)
- Motion & vector animation: `framer-motion` (`MotionConfig reducedMotion="user"` in `main.jsx`) + `lottie-web/build/player/lottie_light` (CSP-safe offline JSON animations under `src/assets/lottie/`)
- Offline fonts: bundled `@fontsource/plus-jakarta-sans` (400–800) + `@fontsource/jetbrains-mono` (400–600), zero external Google Fonts CDN calls
- `flatpickr` for lecturer date fields (`DatePicker` in `src/components/ui/`)

### Environment

Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Purpose |
|---|---|
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `VITE_API_URL` | Backend base URL (default `http://localhost:8002`; desktop build uses `http://127.0.0.1:18002` via `frontend/.env.desktop`) |
| `VITE_MAINTENANCE_MODE` | Web-only lock. `true` / `1` / `yes` / `on` shows `MaintenancePage` for guests and students, and **clears student-only sessions** (token + presence). No login button on that page. Lecturers sign in at **`/staff`**. Student URLs redirect to the lecturer dashboard. Alias `NEXT_PUBLIC_MAINTENANCE_MODE`. Baked at **build** time — change on Vercel then **Redeploy**. Desktop (`VITE_APP_MODE=desktop`) ignores this flag. |

**Desktop offline bundle:** `npm run build:desktop` (`--mode desktop`) → `dist-desktop/` (copy into practice install `ui/dist-desktop/`). Entry `App.desktop.jsx`: synthetic student session, **Import mascot** (`DesktopMascotImport.jsx` pastes a web practice code; local Java pulls equipped/owned ids) and **Import rubric pack** in header (`DesktopRubricPackImport.jsx` — only `Rubric_{year}_Q{n}.agpack` / `Rubric_{name}.agpack`; shows Importing… while the API stages + eagerly materializes packs; after success a blocking **Okay**-only dialog posts `practice-restart` so the host closes and relaunches), `DesktopPracticeStatusBanner` waits for `bootstrapComplete` on `GET /api/desktop/status` then applies that settled state, header replaces the profile/account menu with a direct **Exit** button (`quitPracticeApp` in `utils/desktopQuit.js` → JSON-string `practice-quit` via `chrome.webview` / wry `window.ipc`; import uses `restartPracticeApp` → `practice-restart`), and omits deadline labels/badges and `StudentNotificationBell`. Lecturer offline (`build:desktop-lecturer` → `dist-desktop-lecturer/`, `App.lecturer.desktop.jsx`): Bulk-focused shell; header **Import rubric pack** + **Import roster** (`DesktopRosterImport`, CSV/Excel `student_code` via `offlineRosterImport.js`). Web Term Management **Download roster** (next to Practice pack) exports enrolled IRNs for that import. Web student shell: **Practice folder** on the NavBar (`StudentPracticeBundleDownloadRow.jsx` — label from `public/practice-bundle-version.json`; `StudentOfflinePracticeDownload.jsx` opens the prebuilt zip URL so the browser owns progress (`?access_token=`)). Bump that JSON and redeploy web when shipping a new practice zip; lecturers distribute `.agpack` packs separately.

### Run

- `npm run dev` from `frontend/`
- Root orchestration: `npm run frontend` or `npm start` (both frontend + backend)

### Auth and session

- No `AuthContext` — auth state lives in `App.jsx` + durable browser storage
- Keys: `accessToken`, `user` (JSON with `roles` array) — both in `localStorage` (survives F5 / hard refresh); `readStoredUser` requires a non-expired token
- One-time migrate: if only `sessionStorage` still has those keys, they are copied to `localStorage` and removed from `sessionStorage`
- Legacy `localStorage.token` cleared on logout only (not written)
- Expired JWT (`exp` in the past) clears storage and counts as logged out; revoked sessions still hard-cut on presence/API **401**
- Web entry (`main.jsx`) must not statically import `App.desktop.jsx` — that module’s top-level session seed would overwrite a real JWT with `desktop-local` on every reload
- `user.inCurrentTerm` missing or not `false` counts as enrolled (`isInCurrentTerm` in `authRoutes.js`); student dashboard updates the stored flag via `patchStoredUser`
- Role gate in `App.jsx`: `RequireRole` + URL routes; Admin and lecturer land on the lecturer dashboard. Admin and dual-role users reach student routes (Admin uses the account-menu Student area). A lecturer-dashboard sign-in marks a 5-second gate (`studentAreaGate.js`); Student area stays disabled until that window ends, and the navigation handler awaits the remainder so the student screen does not mount inside the read burst window. Wrong-role **URLs** redirect to the default dashboard. Gated **API** 403 goes to `/no-access` (session kept). 401 clears the session and returns to login. Burst-guard **429** goes to `/rate-limited` (session kept; auto-return after cool-down)
- `GoogleOAuthProvider` wraps the app in `App.jsx`

### API integration

- Shared `apiFetch` in `src/utils/apiFetch.js` for signed-in calls (401 → login, 403 → `/no-access`, 429 → `/rate-limited` via `enterRateLimitJail`; desktop SPA skips jail)
- Login / Google / first-time setup / forgot / reset keep native `fetch` plus `readFriendlyAuthError` and call `enterRateLimitJail` on 429
- Change password uses `apiFetch` with `authHandling: 'self'` so 401 stays on the form (429 still opens the jail)
- No Vite proxy — backend must allow CORS for frontend origin
- Upload endpoint requires `Authorization: Bearer <token>` header

### Theme

- **Edit colors in config files:** `src/theme/presets/*.js` registered in `src/theme/tokens.js` (`light` / Classic Slate, `sand` / Sand, `evergreen` / Evergreen, `dark` / Midnight, `graphite` / Graphite, `scarlet` / Scarlet — `navy`, `on-navy`, `gold`, `primary`, `on-primary`, `secondary`, `success`, `error`, `warning`, `info`, `purple`, `shadow`, surfaces, charts). Follows a 60-30-10 Corporate EdTech hierarchy (60% neutral architectural surfaces, 30% structural brand + Teal, 10% action CTA + Gold/semantic highlights; Purple ≤ 10% AI-only)
- **App naming + in-app logo:** `src/theme/brand.js` — graduation cap icon via `AppLogo` (`src/components/ui/AppLogo.jsx`)
- **Tab favicon:** drop an image into `public/brand/` (`.png`, `.svg`, `.webp`, …). Optional `logo.<ext>` takes priority (`png` > `svg` > `webp` > …); otherwise newest file wins. Mid-session drops need `npm run theme:sync` (or restart dev).
- **`npm run theme:sync`** (also runs before `dev` / `build`) validates identical token keys across all presets in `src/theme/presets/*.js`, regenerates `src/theme/tokens.generated.css` (`:root`, `:root.dark:not([data-theme])`, and `:root[data-theme="<id>"]` with `color-scheme`, `--<token>` hex, and `--<token>-rgb` channels), `src/theme/brand.assets.generated.js`, and the favicon block in `index.html`
- Tailwind semantic classes (`bg-navy`, `bg-primary`, `text-success`, `bg-surface`, …) map to `--*-rgb` CSS variables (`rgb(var(--*-rgb) / <alpha-value>)`) — use these in components, never raw `blue-600` / `purple-*` / hex backgrounds
- **Design bans:** zero CSS/Tailwind gradients (`linear-gradient`, `radial-gradient`, `conic-gradient`, `bg-gradient-*`) anywhere in `src/`, and zero nested bordered cards ("no card-inside-card" — use flush dividers, borderless tints, or `border-l-4` strips inside cards)
- `ThemeContext` — OS default (`dark`/`light`) on first visit, `localStorage` key `oop-theme`, sets `data-theme="<id>"` and `.dark` whenever `colorScheme === 'dark'` synchronously before mount; single `ThemeProvider` in `main.jsx`
- `ThemeToggle.jsx` — 40px circular trigger matching the header avatar button in the existing slot that fans out 3 enlarged 52px theme orbs per page along a tight radial arc (`r=86`, `ThemeToggle.css` + Framer Motion spring, unique icon & `orbColor` per preset) with mouse-wheel, clickable page pill (`1/2`, `2/2`), and `ArrowLeft`/`ArrowRight`/`PageUp`/`PageDown`/`Escape`/outside-click support; used in `Header` and auth/maintenance pages
- Persist feedback: `ToastProvider` in `main.jsx`; screens call `useToast()` after save/delete mutations (success and fail)
- Dialog popups: `DialogProvider` in `main.jsx` + `useDialog()`; zero native browser `window.alert`/`window.confirm` dialogs; 3 tiers (`safety`, `warning`, `dangerous`) configured in `src/config/dialogConfig.js` and rendered via `PopupDialog.jsx` (`z-[120]`)
- Global scrollbar styling in `src/index.css` (thin thumb using `--surface-tertiary`, transparent track) on `html` and overflow containers
- Dark mode & 3D helpers in `src/index.css`: `color-scheme` is emitted per theme in `tokens.generated.css`; `.dark` scales `.shadow-stage-1/2/3` via `--shadow-rgb` alongside `.perspective-1000` / `.preserve-3d` and `@media (prefers-reduced-motion: reduce)` guards
- Grading status helpers: `src/theme/statusClasses.js`
- Design reference: `docs/design/DESIGN_SYSTEM_SKILL.md`, `docs/design/color-theory-light-dark-theme.md`, and `design-system/oop-autograder/MASTER.md`

### Design intelligence (UI/UX Pro Max)

- Cursor skill: `.cursor/skills/ui-ux-pro-max/` — auto-activates for UI/UX design, build, review, and fix work
- Persisted design rules: `design-system/oop-autograder/MASTER.md`; page overrides in `design-system/oop-autograder/pages/[page].md`
- **Color contract:** keep `src/theme/tokens.js` as the source of truth for palette; apply MASTER.md for layout, typography, spacing, interaction, accessibility, and anti-patterns
- Stack searches: `python .cursor/skills/ui-ux-pro-max/scripts/search.py "<query>" --stack react`
- Regenerate or tune: `--design-system --density 8` for dashboard density; `--variance` / `--motion` for visual boldness and animation

### Mock vs live data

| Area | Source |
|---|---|
| Auth, user CRUD, labs list, student upload | Live API |
| Lecturer dashboard overview, lab statistics, submissions | Live API (`/api/lecturer/overview`, `/api/labs/{id}/statistics`, `/api/labs/{id}/submissions`) |
| Reports page | Live API (`/api/analytics/dashboard`) |
| Student history and stats | Live API via `StudentHistoryPage` (`my-history`, `my-labs`) |
| Weekly ranking | Live API (`GET /api/students/ranking/current`, lecturer `GET /api/lecturer/bootstrap/ranking`) |
| Term management | Live API (`TermManagement.jsx` → `/api/lecturer/terms`, `GET /{id}/roster`, `GET /{id}/desktop-pack` download for offline student practice, Excel import by IRN or email; unmatched rows via **Details**; roster **Suspend** / **Restore** via `/api/users/{id}/suspend` and `/unsuspend`; **Email quarter** via `POST /mail` to the current quarter) |
| Submission management (lecturer) | Live API (`SolutionManagement.jsx` → `/api/lecturer/labs`, testcase endpoints under `.../challenges/{id}/testcases`) |

## Work Guidance

- New screens go in `src/pages/`; reusable widgets in `src/components/`
- Match existing Tailwind utility patterns; login screens use custom CSS (`LoginUI.css`)
- Pass `user` and `onLogout` props from `App.jsx` down to dashboards
- When wiring new API calls, follow existing `fetch` + `API_BASE` pattern until a shared client is extracted
- Form field validation rules live in `src/utils/validation.js`; use inline errors and disable submit until valid
- Editable table and list rows wire `onDoubleClick` via `handleRowDoubleClickEdit` in `src/utils/rowDoubleClick.js` so double-clicking a row opens its edit/manage form without misfiring on nested interactive controls (`button`, `input`, `a`, etc.)
- Score and count display via `formatNumber` in `src/utils/formatters.js` always floors (never half-up)
- API error bodies: adjust copy in `src/config/apiErrorMessages.js`; mapping in `src/utils/apiError.js` (`readFriendlyApiError`, `toFriendlyError`, `friendlyLoadErrorFromResponse`). Never surface raw backend `message`/`error`/`detail` except for contexts in `BACKEND_MESSAGE_CONTEXTS` (and download 403/404/503). **429** → rate-limit jail, not toast-only busy. Context `import` (desktop pack): backend message for 400/409/413/422; network → `DESKTOP_IMPORT_NETWORK`. Context `solution-import` (lecturer folder): backend message for 400/404/409/413/422; network → `FRIENDLY.SERVER_BUSY`. Context `streak-pet` (header mascot mission): `STREAK_PET_ERROR_MESSAGES`; network → that default, not generic busy. Context `upload` may show backend message (e.g. sandbox waking). `Sandbox is starting` is also a client-validation pass-through prefix.
- Default `Footer` (AppShell) calls `GET /api/presence/count` on mount, route change, window focus, and tab visible (no interval timer — idle tabs do not wake a serverless API). Hidden tab / `pagehide` / logout send `DELETE /api/presence/leave`. Count is far-left, course title stays centered. Presence **401** (revoked session) clears storage and returns to login; other `apiFetch` **401** paths still hard-cut. Idle open tabs may show signed-in UI until the next presence probe or API call. Presence paths are excluded from the server burst budget.
- Rate-limit jail: `RateLimitedPage` at `/rate-limited`; prior path in `sessionStorage` via `src/utils/rateLimitJail.js`; hold from `Retry-After` or 5s then return
- Student header, right to left: equipped mascot (`headerAddon`), account menu (web) or direct **Exit** button (desktop), mascot shop, gacha summon (showing ticket balance), OOP Blitz (`Blitz` pill with remaining daily runs or `Resume`), streak flame (`headerBeforeUserMenu`). Streak flame popover awards 8 roll tickets/day (login: 2, submits: up to 3, pets: 2, streak all-clear: 1 = 56 tickets/week) to power gacha summon. On web, Logout is the last item in the account menu, under Change Password. StudentDashboard sets `showMascotPracticeToken`; AppShell must forward that prop to Header so **Copy Mascot Code** / **New Mascot Code** appear below Change Password. Home, History, and Ranking use the lecturer nav bar on the next row, aligned to the start, with no hamburger. Out-of-term students see History only. Desktop omits the profile/account menu (shows **Exit** only), Ranking, streak flame, points/shop, OOP Blitz, mission pets, deadline labels/badges, and the notification bell; header paints the snapshot mascot (fox until **Import mascot**).
- Signed-in web `AppShell` mounts a Feedback FAB (`fixed` bottom-right `z-[90]`, under modals/toast). Login and desktop (`VITE_APP_MODE === 'desktop'`) do not show it. Form: `frontend/src/components/feedback/`.
- Post-upload refresh updates stats cards + challenges sidebar + class panel only (`isRefreshingResults`); lab selector and DropZone stay mounted
- Class tab data is cached per challenge id in memory; switching back to a loaded challenge skips `/class`
- Student detail GETs (`/class`, `/mmd`, `/testcases`) and lab `/stats` omit `studentId` when `user.id` is missing (desktop `DESKTOP_USER`); the API resolves the local student from the JWT principal. Do not gate those fetches on client `studentId` — thin `lab_result` after upload relies on the sidecar GETs

## Verification

- `npm test` (Vitest) — utils smoke under `src/utils/__tests__/` (`authRoutes`, `formatters`, `apiError`, `maintenanceMode`, `desktopMode`, `rateLimitJail`, `rowDoubleClick`, `bulkFolderParse`, `moodleZipIngest`, etc.)
- `npm run build` must succeed
- `npm run build:desktop` (`--mode desktop`) outputs `dist-desktop/` for the offline student bundle (`App.desktop.jsx`, no Google client required)
- `npm run build:desktop-lecturer` for the offline lecturer Bulk UI
- Manual: login flow (Google + IRN), role dashboards, user CRUD, student upload via `DropZone`

## Child DOX Index

| Path | Scope |
|---|---|
| `src/pages/AGENTS.md` | Screen orchestration, navigation model, page-to-API mapping |
| `src/components/ui/AGENTS.md` | Shared UI primitives and upload contract |
| `src/components/auth/holidays/AGENTS.md` | Pluggable pure-background seasonal scenes behind the auth popup for the 7 major holidays |
| `src/components/lecturer/AGENTS.md` | Lecturer grading dashboard widgets |
| `src/components/student/AGENTS.md` | Student history, profile, upload inputs, Operation Test tab when OT applies |
| `src/components/feedback/AGENTS.md` | Viewport Feedback FAB and submit form |
| `src/components/ranking/AGENTS.md` | Shared weekly ranking table (`RankingBoard`) |

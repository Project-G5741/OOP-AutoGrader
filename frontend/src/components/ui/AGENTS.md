# UI Primitives

## Purpose

Reusable, role-agnostic UI building blocks shared across lecturer and student flows.

## Ownership

| File | Role |
|---|---|
| `SortableTableHeader.jsx` | Clickable table header with dual-chevron sort affordance (inactive faded pair; active direction highlighted); optional `after` slot is inline on the same text line as the label |
| `Button.jsx` | Styled button variants |
| `Card.jsx` | Container card wrapper |
| `Select.jsx` | Labeled `Combobox` wrapper (card layout) |
| `Combobox.jsx` | Modern theme-adaptive combobox: input + chevron, anchored floating popover with stage-3 elevation, trailing checkmark, micro-animations, theme tokens, support for icons/descriptions/badges; non-searchable fields open the list on click anywhere; optional `searchable`, `size="sm"` |
| `ScorePill.jsx` | Colored score badge (`ScorePill`, `ScoreSectionHeader`) for MMD/Class/Testcase headers |
| `DropZone.jsx` | Folder drag/drop upload with backend integration |
| `Toast.jsx` | Viewport toast (`success` / `error` / `warning`). Auto-dismiss default 3s. `persist: true` stays until **Dismiss**. Optional `actionLabel` + `onAction` (import **Show details**). |
| `DangerAlert.jsx` | Destructive inline alert (`role="alert"`, error semantic tokens) for high-severity notices |
| `PopupDialog.jsx` | Universal alert/confirm dialog primitive supporting 3 severity tiers (`safety`, `warning`, `dangerous`); portal backdrop (`z-[120]`), Phosphor duotone icons, stage-3 elevation, keyboard and focus management |
| `ModalOverlay.jsx` | Full-viewport modal backdrop via `createPortal` to `document.body` (`z-[100]`, `backdrop-blur-sm`); use for dialogs so they cover the app header |
| `Modal.jsx` | Centered dialog shell built on `ModalOverlay`; optional `showClose` (default true) hides the top Close when the dialog already has Cancel |
| `AppLogo.jsx` | Graduation cap logo from `src/theme/brand.js` — variants: `header`, `login`, `inline` |
| `sidebar.jsx` | shadcn-style `SidebarProvider` / `Sidebar` / `SidebarInset` / `SidebarTrigger`. Desktop offcanvas clips a fixed-width rail (`18rem`) and slides it; inner text does not reflow. |
| `item.jsx` | shadcn-style list `Item` (`ItemTitle`, `ItemDescription`, `ItemMedia`, `ItemActions`) |
| `badge.jsx` | Small status chip (`default`, `secondary`, `outline`, `warning`, `destructive`, `navy`, `teal`, `gold`, `success`, `ai`, `deadline-3`, `deadline-2`, `deadline-1`) |
| `LabPrefixBadge.jsx` | Official (`navy`), Practice (`teal`), Midterm or Final (`gold`) lab badge. Unknown or missing prefix displays as Official |
| `DatePicker.jsx` | Flatpickr calendar (`Y-m-d` value, `d.m.Y` display); themed in `datepicker.css` |
| `cn.js` | Class-name join helper |
| `Progress.jsx` | Determinate progress bar (`value` / `max`, `role="progressbar"`) |
| `PasswordStrengthField.jsx` | First-login password field with four-part strength meter, rule checks, and eye toggle (styles scoped to `.u036`) |
| `LottieAnimation.jsx` | CSP-safe offline SVG Lottie wrapper (`lottie-web/build/player/lottie_light`) for `src/assets/lottie/*.json`; locks calm frame under `prefers-reduced-motion` |
| `LoginBackground.jsx` | Auth screen background container shared across `LoginUI`, `ForgotPasswordUI`, `ResetPasswordUI`, and `FirstTimeSetupUI`; renders the active major holiday background scene from `src/components/auth/holidays/registry.js` (or `DefaultBackgroundScene` when no holiday is active / on offline desktop) |
| `MotionPrimitives.jsx` | Perspective 3D & Framer Motion primitives: `StageCard3D`, `StaggerGroup`, `StaggerItem`, `AnimatedCounter` (final figure, no count-up), `EmptyState`, `GradingActivityVisual` |
| `KpiTickBar.jsx` | 3 px goal/share track; muted fill unless `problem` |

## Local Contracts

### DropZone upload contract

- Accepts props: `labId`, `attemptNumber`, `authToken`, `onUploadComplete` (and styling props)
- Shows a one-line **Folder format** hint above the drop zone. Default: `IRN_YourName` / `challenge_1`, …; optional text after the name (e.g. `_lab_1`) is ignored. When `labPrefix` is **Midterm** or **Final**, hint and client validation expect `.java` and `.mmd` directly under `IRN_YourName` (no `challenge_n` folders); the server remaps into the single challenge before compile.
- Client-side filter: `.mmd`, `.java`, and `.git/**`. Root may include `.git` beside `challenge_*` folders. Do not mention plagiarism to the student.
- Builds `FormData` with `files` entries; each entry uses `webkitRelativePath` as the multipart filename (preserves folder structure for backend challenge detection)
- Endpoint: `POST /api/submissions/{labId}/{attemptNumber}/upload` — `{attemptNumber}` is a positive placeholder; the server assigns `MAX(attempt)+1`
- After HTTP 200, `onUploadComplete` is awaited even if the JSON body fails to parse (attempt count must still advance)
- Header: `Authorization: Bearer ${authToken || getAccessToken()}` (`localStorage` session)
- Errors surfaced in-component (`uploadError`) and as an error **Toast** via `useToast()`; API failures use friendly messages from `apiError.js` (never raw backend diagnostics)

### Toast persist feedback

- `ToastProvider` wraps the SPA in `main.jsx`. Screens call `useToast()` (object `{ message, type, actionLabel, onAction, persist }` or `(message, type)`). Pass an **array** of toast objects to show a stacked batch (e.g. upload score + compile error); `showToast(null)` clears all
- Persist mutations (create/update/save/delete/suspend/enroll) show success or error. Excel import warnings use `persist: true` so they stay until dismissed; **Show details** lists missing vs already-enrolled students.
- Toast portals to `document.body` at `fixed right-6 bottom-20 z-[110]` so it stays visible over modals (`z-[100]`) and floats cleanly above the feedback FAB without colliding with the top-right header mascot or speech bubbles

### Dialog popup & alert system

- `DialogProvider` wraps the SPA in `main.jsx` and provides `useDialog()`.
- Zero native browser dialogs: `window.alert`, `window.confirm`, and `window.prompt` are intercepted by `installBrowserDialogGuard()` to ban native browser "says:" dialogs.
- Categorized into 3 severity tiers configured in `src/config/dialogConfig.js`:
  - `safety`: Positive, informative notices or low-risk actions (`ShieldCheck`, Teal/Secondary wash, Primary CTA).
  - `warning`: Cautions, non-destructive confirmations, points spending (`Warning`, Amber wash, Warning CTA).
  - `dangerous`: Destructive actions, mascot code replacement, deletions (`WarningOctagon`, Crimson/Error wash, Destructive CTA).
- Rendered via `PopupDialog.jsx` portaled at `z-[120]` with stage-3 elevation, keyboard escape handling, and focus lock.

### Button, Card, Select, DatePicker

- Filled `bg-primary` / `bg-navy` controls use `text-primary-foreground` / `text-navy-foreground` (maps to `--on-primary` / `--on-navy`). Do not use `text-on-primary` — that class is not the Tailwind token name and inherits low-contrast body text.
- No external state management — controlled via props
- `DatePicker` stores ISO `Y-m-d` (API) and shows `d.m.Y`; calendar-only (no free typing of invalid days)

## Work Guidance

- Keep primitives generic — no role-specific logic here
- Single-level card rule ("no nested bordered cards"): `StageCard3D` and `Card` are top-level surfaces only; inner callouts/empty states/bars must use borderless `bg-surface-secondary` tints, flush dividers (`border-t`/`divide-y`), or left-accent strips (`border-l-4`)
- Upload contract must stay aligned with `SubmissionStorageService` folder layout on the backend
- New shared widgets belong in this folder, not in role-specific component folders

## Verification

- Manual: drag a folder with `challenge_1/*.java` and `.mmd` files; confirm upload succeeds with valid JWT

## Child DOX Index

No child docs.

---
title: Moodle Assignment Zip Bulk Grading - Plan
type: feat
date: 2026-12-20
topic: moodle-assignment-zip-bulk
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-brainstorm
execution: code
---

# Moodle Assignment Zip Bulk Grading - Plan

## Goal Capsule

- **Objective:** Let a lecturer on Bulk Grading (Lab mode) drop a Moodle “download all submissions” zip so the product unpacks nested `.zip` archives into the existing Lab student tree, then parse-confirm-grade as today.
- **Product authority:** This Product Contract. Extends ephemeral Bulk Grading; does not change student self-upload, Score persistence, or Exam folder shape.
- **Open blockers:** None.
- **Stop conditions:** Do not unpack `.7z`. Do not invent an IRN from Moodle folder names. Do not persist bulk grades. Do not change Exam mode to accept Moodle zips in this work.

---

## Product Contract

**Product Contract preservation:** unchanged (R1–R13, F1–F4, AE1–AE6, Key Decisions preserved). Planning resolved deferred detect/unpack location into KTDs.

### Summary

Bulk Grading Lab mode accepts either the existing unzipped Main folder or one Moodle assignment zip. Nested `.zip` files unpack until `challenge1`…`challengeN` (or `challenge_n`) appear. Student ID comes from the `IRN_Name` folder that contains those challenge folders. Student display name is enrollment `fullName` for that IRN. After that tree exists, confirm, skip reasons, enrollment gates, Start Grading, results, plagiarism, and the submission drawer stay the current Bulk Grading product.

### Problem Frame

Lecturers download one Moodle zip (`Name_moodleId_assignsubmission_file` folders, each holding a student archive). Bulk Grading today only understands an already-unzipped Main folder of `IRN_Name` trees. Manual unpack of dozens of nested zips is the gap this work removes.

### Key Decisions

- **Reuse Bulk Grading, do not add a new nav** (session-settled: user-directed — chosen over a new screen: same Lab + lab pick + drop). Governs R1, R2.
- **Moodle zip and Main folder both remain valid Lab drops** (session-settled: user-directed — chosen over Moodle-zip-only: auto-detect which was dropped). Governs R2, R3.
- **Inner archives are `.zip` and `.rar`** (session-settled: user-directed — later chosen over zip-only: student dumps use both). Governs R5, R6.
- **IRN comes from the innermost `IRN_Name` folder that holds the challenge folders** (session-settled: user-directed — chosen over zip filename or Moodle folder name: Moodle ids are not IRNs; `lab4.zip` is fine if the inner folder is `IRN_Name`). Governs R7, R8, R9.
- **Keep unpacking until challenge folders exist** (session-settled: user-directed — chosen over a fixed one- or two-level unpack: extra wrapper folders and nested zips are common). Governs R4, R10.
- **Exam stays folder-only** (session-settled: user-directed — chosen over Moodle zip in Exam: Exam remains `IRN_Name` with flat `.java`/`.mmd`). Governs R12.
- **Web and lecturer offline Bulk share this ingest** (session-settled: user-directed — chosen over web-only). Governs R13.
- **Enrollment and 10-digit IRN gates still apply after unpack** (session-settled: user-approved — chosen over grading every unpacked 10-digit IRN: confirm synthesis kept existing Bulk membership). Governs R11.

### Requirements

**Drop and detect**

- R1. The lecturer still selects a lab and **Lab** mode, then drops into the existing Bulk Grading drop zone.
- R2. Lab mode accepts (a) an unzipped Main folder in the current Lab shape, or (b) a single Moodle assignment zip whose top-level entries are `*_assignsubmission_file` student folders.
- R3. The product distinguishes (a) vs (b) without a second lecturer control. A Main-folder drop must not be treated as a failed Moodle zip.

**Unpack**

- R4. For a Moodle zip, each student `*_assignsubmission_file` folder is expanded: nested `.zip`/`.rar` files and extra wrapper directories are opened or walked until challenge folders matching the existing Lab challenge-folder pattern are found (`challenge1`, `challenge_1`, and equivalents already used by Bulk).
- R5. Nested `.zip` and `.rar` archives are opened. `.7z` and other archive types are not opened. When challenges sit at an archive root, wrap them in the `IRN_Name` taken from that archive’s file name (e.g. `2431200187_TranThiYen.zip`).
- R6. A student whose only or remaining archive is not `.zip`, or who has no archive, is skipped with a lecturer-readable reason. Other students in the same drop still parse.

**Identity and tree**

- R7. After unpack, the student root is the folder whose name matches `IRN_Name` and that directly contains the challenge folders. Display ID comes from that folder; Student name is Quarter Enrollment `fullName` for the IRN.
- R8. An inner zip named `lab4.zip` (or any non-`IRN_Name` zip name) is accepted when R7’s folder exists inside it.
- R9. If challenge folders are found but no ancestor folder matches `IRN_Name`, that student is skipped. Moodle folder text (`Anh Đoàn Thị Lan_1157674_assignsubmission_file`) is never used as IRN or display ID.
- R10. Challenge folders must still satisfy the selected lab’s Lab-mode shape (count and `.java`/`.mmd` rules already used by Bulk). Shape failures skip that student.

**Unchanged bulk product**

- R11. After a Moodle zip becomes a Lab student tree, the existing 10-digit IRN and current-quarter enrollment gates apply. Failures join the skipped list; Start Grading runs only on accepted students. Bulk remains ephemeral.
- R12. Exam mode continues to accept only the existing Exam Main-folder shape. Dropping a Moodle assignment zip while Exam is selected is not a supported path in this work.
- R13. Website Grading and the lecturer offline Bulk app ingest Moodle zips and Main folders the same way (R2–R11). Grading engines stay the existing bulk grade path.

### Actors

- A1. Lecturer — picks lab + Lab mode, drops Moodle zip or Main folder, reviews accepted/skipped, starts grading, inspects results.
- A2. Enrolled student (by IRN) — membership and display identity only; not interactive.

### Key Flows

- F1. Moodle zip Lab drop
  - **Trigger:** A1 has Lab mode and a lab selected, drops a Moodle assignment zip.
  - **Actors:** A1
  - **Steps:** Detect Moodle zip (R2, R3) → unpack each student to challenge folders (R4–R6) → bind `IRN_Name` (R7–R9) → apply Lab shape + IRN/enrollment gates (R10, R11) → show confirm list.
  - **Outcome:** Accepted students are ready for Start Grading; skipped students show reasons; no grade yet.
  - **Covered by:** R1–R11
- F2. Existing Main folder
  - **Trigger:** A1 drops an unzipped Lab Main folder.
  - **Steps:** Detect Main folder (R3) → existing Lab parse and gates (R11).
  - **Outcome:** Same confirm/grade product as before this work.
  - **Covered by:** R2, R3, R11
- F3. Non-zip inner archive
  - **Trigger:** One Moodle student folder contains only a `.rar`.
  - **Steps:** Skip that student (R5, R6); continue others.
  - **Outcome:** Batch is not aborted.
  - **Covered by:** R5, R6
- F4. Exam unchanged
  - **Trigger:** A1 selects Exam mode.
  - **Steps:** Drop path remains Exam Main folder (R12).
  - **Outcome:** No Moodle-zip unpack in Exam.
  - **Covered by:** R12

```mermaid
flowchart TD
  drop[Lab drop] --> detect{Moodle zip or Main folder}
  detect -->|Main folder| parse[Existing IRN_Name tree]
  detect -->|Moodle zip| each[Each assignsubmission_file]
  each --> arch{Inner archive}
  arch -->|.zip| unpack[Unpack nested zip and wrappers]
  arch -->|rar or empty| skipArch[Skip that student]
  unpack --> ch{Challenge folders found}
  ch -->|no| skipShape[Skip that student]
  ch -->|yes| irn{Ancestor folder is IRN_Name}
  irn -->|no| skipId[Skip that student]
  irn -->|yes| parse
  parse --> gates[10-digit IRN and enrollment]
  gates --> confirm[Confirm then Start Grading]
```

### Acceptance Examples

- AE1. Canonical Moodle Lab zip
  - **Covers:** R2, R4, R7, R11
  - **Given:** Lab mode; Moodle zip with `Anh Đoàn Thị Lan_1157674_assignsubmission_file/2331200002_DoanThiLanAnh.zip` expanding to `2331200002_DoanThiLanAnh/challenge1`…`challengeN` with `.java`/`.mmd`; IRN enrolled.
  - **When:** Lecturer drops the zip and confirms.
  - **Then:** That student is accepted as ID `2331200002` with name from the inner folder; Start Grading can grade them.
- AE2. Zip named lab4.zip
  - **Covers:** R8
  - **Given:** Inner file `lab4.zip` contains `2431200000_SomeName/challenge1`…
  - **When:** Drop parses.
  - **Then:** Student is accepted from `2431200000_SomeName`, not skipped for the zip filename.
- AE3. RAR inner archive
  - **Covers:** R5, R6
  - **Given:** One student folder holds only `.rar`; others hold `.zip` that unpack cleanly.
  - **When:** Drop parses.
  - **Then:** The rar student is skipped with a reason; zip students still appear in accepted/skipped as usual.
- AE4. Challenges without IRN folder
  - **Covers:** R9
  - **Given:** Unpacked tree is `challenge1`… at zip root, no `IRN_Name` folder.
  - **When:** Drop parses.
  - **Then:** That student is skipped; Moodle folder name is not used as ID.
- AE5. Main folder regression
  - **Covers:** R2, R3, R11
  - **Given:** Lecturer drops the pre-existing Lab Main folder shape.
  - **When:** Parse runs.
  - **Then:** Behavior matches current Bulk Lab folder parse (including enrollment skips).
- AE6. Exam Moodle zip not in this work
  - **Covers:** R12
  - **Given:** Exam mode is selected.
  - **When:** Lecturer uses the drop zone.
  - **Then:** Only the existing Exam folder contract applies; this work does not add Moodle-zip success for Exam.

### Scope Boundaries

**In this work**

- Lab-mode Moodle assignment zip ingest on web Bulk Grading and lecturer offline Bulk.
- Auto-detect vs existing Lab Main folder.
- Skip reasons for non-zip archives, missing IRN folder, and existing shape/enrollment failures.

**Deferred / out**

- Opening `.7z`.
- Exam-mode Moodle zip.
- Persisting bulk results to Score/roster.
- Changing student self-upload.
- Guessing IRN from Moodle participant names or Moodle numeric ids.

### Assumptions

- Moodle “download all submissions” zips keep `*_assignsubmission_file` top-level folders. A Lab-mode zip of `IRN_Name` trees is a zipped Main per KTD2, not a failed Moodle zip.
- Challenge-folder recognition reuses the existing Bulk Lab pattern (including `challenge1` and `challenge_1`).
- Unpack-safety numeric caps are implementation (KTD5) as long as ordinary Lab 4 class zips succeed.

### Outstanding Questions

- None classified as Resolve Before Planning.
- Deferred to implementation: exact zip library choice (browser `DecompressionStream` vs a small unzip helper); numeric depth/size caps as long as ordinary Lab 4 class zips succeed (KTD5).

### Success Criteria

- A lecturer can drop a real Moodle Lab zip (Lab 4 style) and reach confirm + grade for students whose inner trees are `IRN_Name/challengeN`.
- `.7z` students skip without aborting the batch; `.rar` students unpack.
- Existing Main-folder Lab drops still parse.
- Exam folder drops still parse; Moodle zip is not a new Exam success path.
- Web and lecturer offline Bulk both accept the Moodle zip drop.
- Grades stay ephemeral.

<!-- ce-section: work-relationships -->
### How This Work Fits Together

This plan owns **Moodle zip ingest into Lab Bulk Grading**. It extends the existing Bulk product rather than replacing it.

- Existing Bulk Grading (`docs/plans/2026-10-06-001-feat-lecturer-bulk-folder-grading-plan.md`) — **Shares** Lab/Exam modes, parse-then-confirm, ephemeral results.
- IRN term gate (`docs/plans/2026-11-13-002-feat-bulk-grading-irn-term-gate-plan.md`) — **Depends on** the same 10-digit + current-quarter skip rules after unpack (R11).
- Lecturer offline Bulk (`docs/plans/2026-11-14-001-feat-lecturer-offline-bulk-grading-plan.md`) — **Shares** ingest behavior (R13); grading parity with web Bulk is unchanged.
- Exam Moodle zip — **Can proceed independently** later; not in this contract (R12).

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Unpack nested `.zip` in the browser, then existing parse and per-student `/bulk-grade`** (session-settled: user-directed — chosen over uploading the Moodle zip to the API: `/bulk-grade` is one student, IRN from path, 50MB per request). Governs R4, R13. Instantiates R2–R11.
- KTD2. **Detect by shape, not a lecturer toggle.** Folder drop (directory entries) stays Main-folder parse. In Lab mode, a `.zip` whose top-level names include `*_assignsubmission_file` is a Moodle assignment zip; a `.zip` whose unpacked paths already look like `IRN_Name/challenge_n/...` is a zipped Main and is fed to `parseBulkMainFolder` without a Moodle skip. Exam mode never unpacks a zip (R12). Governs R2, R3, R12.
- KTD3. **Moodle unpack emits synthetic `{ file, relativePath }` entries** whose paths are `IRN_Name/challenge_n/file` (optional shared Main prefix allowed). Then call existing `parseBulkMainFolder`. Do not teach the parser Moodle folder names. Governs R7–R10.
- KTD4. **Drop zone accepts a directory or a `.zip` file in Lab mode.** Folder picker stays; add a zip file path (drop + `accept=".zip"`). Exam mode does not unpack Moodle zips (R12). Governs R1, R12.
- KTD5. **Cap nested zip depth and expanded size** so zip bombs fail that student or the drop with a skip/error, while a ~50-student Lab 4 Moodle zip still unpacks. Prefer zip over rar when both exist in one slot. Corrupt/password zips skip that student. Sanitize `..` path segments before parse.
- KTD6. **No new bulk-grade API.** `LecturerBulkGradingService` and remapper stay. Desktop-lecturer inherits the same SPA module (`BulkGradingPanel`); rebuild the lecturer dist zip when shipping desktop UI.

### High-Level Technical Design

```mermaid
sequenceDiagram
  participant L as Lecturer
  participant UI as BulkGradingPanel
  participant Z as Moodle zip ingest
  participant P as parseBulkMainFolder
  participant API as POST bulk-grade
  L->>UI: Lab mode drop folder or zip
  alt directory
    UI->>P: walked files
  else zip with assignsubmission_file
    UI->>Z: ArrayBuffer
    Z-->>UI: entries plus skip reasons
    UI->>P: flattened IRN_Name trees
  else zip of Main
    UI->>Z: unzip to paths
    UI->>P: entries
  end
  P-->>UI: accepted skipped
  L->>UI: Start Grading
  loop each accepted student
    UI->>API: multipart files IRN_Name/challenge_n/...
  end
```

### Assumptions

- Chromium `webkitGetAsEntry` remains available on web and WebView2 desktop-lecturer.
- Inner `IRN_Name` folders that fail the existing name regex (diacritics) already skip today; this work does not widen that regex unless needed for ASCII-equivalent names already accepted.
- Desktop RAM can hold one class Moodle zip plus unpacked `.java`/`.mmd` blobs for the confirm session.

### Sequencing

U1 ingest + tests, then U2 panel wiring, then U3 docs and desktop dist zip.

---

## Implementation Units

### U1. Moodle zip ingest and flatten

- **Goal:** Detect Moodle vs zipped Main vs non-zip archive; unpack nested `.zip` until challenge folders; emit parse-ready entries and per-student skip reasons.
- **Requirements:** R2–R10, R12; F1, F3; AE1–AE4
- **Dependencies:** none
- **Files:**
  - create `frontend/src/utils/moodleZipIngest.js`
  - create `frontend/src/utils/__tests__/moodleZipIngest.test.js`
  - modify `frontend/package.json` only if a zip helper is required
- **Approach:**
  1. Detect Moodle when unzipped top segments match `*_assignsubmission_file`.
  2. Per student folder: if the payload is `.zip`, recurse until `CHALLENGE_FOLDER_PATTERN` folders exist; skip `.rar`/`.7z`/empty (R5, R6).
  3. Bind identity to the ancestor folder matching `SUBMISSION_ROOT_PATTERN` that directly contains those challenge folders (R7–R9). Reuse those regexes from `bulkFolderParse.js`.
  4. Rewrite paths to `IRN_Name/challenge_n/...` and build `File` blobs for `.java`/`.mmd` only.
  5. Zipped Main (no assignsubmission folders): unzip once (and nested student zips only if still archives) into entries for `parseBulkMainFolder`.
  6. Apply KTD5 caps; never use Moodle folder text as IRN.
- **Patterns to follow:** `frontend/src/utils/bulkFolderParse.js` skip-reason objects; Vitest fixtures under `frontend/src/utils/__tests__/`.
- **Execution note:** Implement ingest test-first with in-memory zip bytes (canonical Moodle tree, `lab4.zip`, rar skip, challenges without IRN).
- **Test scenarios:**
  - Covers AE1. Moodle zip with `Name_id_assignsubmission_file/IRN_Name.zip` → `IRN_Name/challenge1/...` yields that relative path and IRN.
  - Covers AE2. Inner `lab4.zip` wrapping `IRN_Name/challenge1` still binds that `IRN_Name`.
  - Covers AE3. Student slot with only `.rar` returns a skip reason and does not throw; sibling zip students still emit entries.
  - Covers AE4. Challenge folders at zip root with no `IRN_Name` ancestor → skip, Moodle folder unused.
  - Nested extra wrapper folder plus nested zip still finds challenges (R4).
  - Zip-slip `../` segments are dropped or skipped, not emitted.
  - Depth/size cap exceeded skips or fails that student without hanging.
  - Top-level zip of `IRN_Name/challenge_1/A.java` is not classified as failed Moodle (KTD2).
- **Verification:** `npm test` in `frontend/` covers the new Vitest file; no network.

### U2. Bulk drop zone: zip or folder

- **Goal:** Lab-mode drop and file input accept a Moodle/Main zip or a Main folder; Exam stays folder parse; confirm list still uses `parseBulkMainFolder`.
- **Requirements:** R1, R3, R11–R13; F1, F2, F4; AE5, AE6
- **Dependencies:** U1
- **Files:**
  - modify `frontend/src/components/lecturer/BulkGradingPanel.jsx`
  - create `frontend/src/utils/__tests__/bulkFolderParse.test.js` (Main-folder regression if missing)
  - modify `frontend/src/components/lecturer/AGENTS.md`
- **Approach:**
  1. On drop: if a file entry is `.zip` and mode is Lab, run U1 then `parseBulkMainFolder` with enrolled IRNs; merge ingest skips with parse skips.
  2. Directory drops keep `walkEntry` → parse only (AE5).
  3. Exam mode: do not run Moodle unpack; zip drops are not a success path (AE6 / R12).
  4. Enable picking a `.zip` without breaking `webkitdirectory` folder pick (KTD4).
  5. Copy on the drop well: Lab may drop Moodle zip or Main folder. No extra policy paragraphs.
  6. `App.lecturer.desktop.jsx` needs no fork if it already mounts `BulkGradingPanel` (R13).
- **Patterns to follow:** existing `applyEntries` / `handleDrop` / `handleInputFiles` in `BulkGradingPanel.jsx`; `startGrading` multipart `folderName/studentRelativePath`.
- **Test scenarios:**
  - Covers AE5. Lab directory entries still parse as today (including enrollment skip).
  - Lab zip file path goes through ingest before parse; accepted `files` are `File` objects `startGrading` can append.
  - Exam mode with a Moodle zip does not produce Moodle-unpacked accepted students.
  - Ingest skip (rar) appears in the skipped list next to parse skips; Start Grading still enabled for accepted.
- **Verification:** Vitest for parse regression; manual smoke on web and desktop-lecturer: Lab zip → confirm → one student `/bulk-grade` (existing API).

### U3. Docs and lecturer dist zip

- **Goal:** Document the Lab zip drop; ship the same UI in the offline lecturer zip.
- **Requirements:** R13
- **Dependencies:** U2
- **Files:**
  - modify `docs/USER_GUIDE.md` (Bulk Grading drop)
  - modify `docs/DESKTOP_LECTURER_DIST.md` if drop contract is listed
  - modify `frontend/AGENTS.md` / `frontend/src/components/lecturer/AGENTS.md` as needed
  - `backend/target` lecturer zip per desktop-profile rule after `build:desktop-lecturer`
- **Approach:** Update drop contract only. Do not add unsolicited helper copy in the UI beyond the drop hint in U2.
- **Test expectation:** none -- documentation and packaged dist; verify assemble/build of lecturer zip when shipping desktop.
- **Verification:** Docs name Moodle assignment zip + Main folder for Lab; Exam folder-only; desktop zip rebuilt if this branch ships the lecturer app.

---

## Verification Contract

| Check | When |
|---|---|
| `npm test` in `frontend/` | After U1 and U2 |
| `npm run build` in `frontend/` | Before calling the unit done |
| `npm run build:desktop-lecturer` | Before shipping desktop UI (U3) |
| Lecturer smoke: Lab 4 Moodle zip → confirm includes `2331200002` style IRNs; rar row skipped; Main folder still parses; Exam folder still parses | Closes the feature |
| Do not POST the assignment zip to `/bulk-grade` | Architecture (KTD1) |

---

## Definition of Done

- U1–U3 complete against R1–R13 and AE1–AE6.
- Product Contract IDs unchanged.
- Web and desktop-lecturer use the same ingest path.
- No `/bulk-grade` contract change; grades remain ephemeral.
- Desktop lecturer zip under `backend/target` updated when the desktop UI ships.

## System-Wide Impact

Lecturers (web Grading + offline Bulk) drop Moodle zips. Students and Score are untouched. Cloud API payload stays per-student multipart.

## Risks

- Browser memory on large class zips — mitigate with KTD5 caps and `.java`/`.mmd` only.
- Default UI mode is Exam — Moodle zip fails closed until Lab is selected (R12).
- Inner `IRN_Name` diacritics already fail `SUBMISSION_ROOT_PATTERN`; same skip as folder dumps.

## Sources

- Repo research: `BulkGradingPanel.jsx`, `bulkFolderParse.js`, `LecturerBulkGradingService`, 50MB multipart, no existing student-tree unzip.
- `docs/solutions/`: no Moodle/Bulk zip learning.

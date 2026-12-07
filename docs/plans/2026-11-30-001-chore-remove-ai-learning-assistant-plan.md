---
title: Remove student AI Learning Assistant
date: 2026-11-30
status: approved-for-execution
topic: remove-ai-learning-assistant
---

# Remove student AI Learning Assistant

## Goal

Delete the student AI Learning Assistant end-to-end (code, schema, UI, feature docs). Leave only a minimal removal record.

## Scope

**In**
- Backend `ai/` package, `StudentAiController`, AI repos/DTOs/config/env, burst exemption
- `lab.ai_enabled` column + lecturer toggle API/UI
- `ai_feedback_cache` and `ai_student_credential` tables
- Frontend AI panel/settings + student/lecturer wiring
- Feature plans, USER_GUIDE / CONCEPTS / AGENTS feature prose; replace create SQL with drop SQL

**Out**
- Unrelated Gemini mentions in design-skill tooling / logo generation
- Desktop grading (feature was cloud-only)

## Approach

1. Delete AI source/tests/UI files.
2. Strip `aiEnabled` from Lab entity, lab list DTO, structure response, clone/create paths, lecturer PATCH.
3. Replace create migrators with one `AiLearningAssistantRemovalSchemaMigrator` that drops tables + column (`IF EXISTS`).
4. Replace create operator SQL with one removal SQL; update indexes.
5. Wipe feature docs; keep this plan + short removal note under `docs/solutions/` or sql README.

## DB

On cloud startup (`!desktop`):

```sql
DROP TABLE IF EXISTS ai_feedback_cache;
DROP TABLE IF EXISTS ai_student_credential;
ALTER TABLE lab DROP COLUMN IF EXISTS ai_enabled;
```

## Verification

- Grep: no `StudentAi`, `AiLearning`, `ai_enabled`, `/api/students/ai`, `APP_AI_`
- `SchemaMigratorCatalogTest` lists the removal migrator only (not create migrators)
- Targeted `mvn test` for schema catalog + authorization probes

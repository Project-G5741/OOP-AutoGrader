---
module: ai-learning-assistant
tags: [removal, schema, student]
problem_type: feature-removal
date: 2026-11-30
---

# Student AI Learning Assistant removed

The Gemini BYOK Conceptual hint feature was deleted end-to-end (API, UI, docs).

**Schema cleanup:** `docs/sql/2026-11-30-remove-ai-learning-assistant.sql` and startup migrator `AiLearningAssistantRemovalSchemaMigrator` drop `ai_feedback_cache`, `ai_student_credential`, and `lab.ai_enabled`.

**Plan:** `docs/plans/2026-11-30-001-chore-remove-ai-learning-assistant-plan.md`

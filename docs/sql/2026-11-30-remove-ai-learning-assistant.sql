-- Operator-run: remove student AI Learning Assistant schema.
-- Startup migrator AiLearningAssistantRemovalSchemaMigrator applies the same statements on PostgreSQL.
-- Drops validated hint cache, encrypted BYOK credentials, and lab.ai_enabled.

DROP TABLE IF EXISTS ai_feedback_cache;
DROP TABLE IF EXISTS ai_student_credential;
ALTER TABLE lab DROP COLUMN IF EXISTS ai_enabled;

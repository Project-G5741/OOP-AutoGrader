-- Operator mirror: student AI assistant + lecturer AI-assisted grading removal.
-- Startup: AiFeaturesRemovalSchemaMigrator applies the same drops on cloud PostgreSQL.

DROP TABLE IF EXISTS ai_grading_review_override;
DROP TABLE IF EXISTS ai_grading_criterion_result;
DROP TABLE IF EXISTS ai_grading_run;
DROP TABLE IF EXISTS ai_grading_calibration_example;
DROP TABLE IF EXISTS ai_grading_spec_ai_proposal;
DROP TABLE IF EXISTS ai_grading_analysis_run;
DROP TABLE IF EXISTS ai_grading_specification;
DROP TABLE IF EXISTS ai_feedback_cache;
DROP TABLE IF EXISTS ai_student_credential;
ALTER TABLE lab DROP COLUMN IF EXISTS ai_enabled;
ALTER TABLE lab DROP COLUMN IF EXISTS ai_grading_enabled;
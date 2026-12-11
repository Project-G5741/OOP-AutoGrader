-- Operator mirror: ai-assisted grading tables + lab flag.
-- Startup SoT: AiAssistedGradingSchemaMigrator (@Profile !desktop & !desktop-lecturer)

ALTER TABLE lab
    ADD COLUMN IF NOT EXISTS ai_grading_enabled BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS ai_grading_specification (
    id UUID PRIMARY KEY,
    lab_id UUID NOT NULL REFERENCES lab (id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    status VARCHAR(16) NOT NULL,
    body_json JSONB NOT NULL,
    body_sha256 VARCHAR(64) NOT NULL,
    rule_engine_version VARCHAR(64) NOT NULL,
    approved_by UUID REFERENCES user_account (id),
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_ai_grading_spec_lab_version UNIQUE (lab_id, version)
);

CREATE TABLE IF NOT EXISTS ai_grading_spec_ai_proposal (
    id UUID PRIMARY KEY,
    analysis_run_id UUID NOT NULL,
    model_identifier VARCHAR(128) NOT NULL,
    prompt_version VARCHAR(64) NOT NULL,
    raw_response TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_grading_analysis_run (
    id UUID PRIMARY KEY,
    lab_id UUID NOT NULL REFERENCES lab (id) ON DELETE CASCADE,
    status VARCHAR(32) NOT NULL,
    material_snapshot_sha256 VARCHAR(64),
    parser_summary_json JSONB,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ai_grading_calibration_example (
    id UUID PRIMARY KEY,
    specification_id UUID NOT NULL REFERENCES ai_grading_specification (id) ON DELETE CASCADE,
    label VARCHAR(32) NOT NULL,
    source_snapshot_sha256 VARCHAR(64) NOT NULL,
    expected_result_json JSONB NOT NULL,
    lecturer_approved BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_grading_run (
    id UUID PRIMARY KEY,
    lab_id UUID NOT NULL REFERENCES lab (id) ON DELETE CASCADE,
    specification_id UUID NOT NULL REFERENCES ai_grading_specification (id),
    rule_engine_version VARCHAR(64) NOT NULL,
    shadow_mode BOOLEAN NOT NULL DEFAULT true,
    status VARCHAR(32) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ai_grading_criterion_result (
    id UUID PRIMARY KEY,
    run_id UUID NOT NULL REFERENCES ai_grading_run (id) ON DELETE CASCADE,
    submission_id UUID REFERENCES lab_submission (id) ON DELETE SET NULL,
    criterion_id VARCHAR(64) NOT NULL,
    passed BOOLEAN,
    uncertain BOOLEAN NOT NULL DEFAULT false,
    score_raw NUMERIC(10, 2),
    evidence_json JSONB,
    advisory_feedback TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_grading_review_override (
    id UUID PRIMARY KEY,
    criterion_result_id UUID NOT NULL REFERENCES ai_grading_criterion_result (id) ON DELETE CASCADE,
    original_passed BOOLEAN,
    revised_passed BOOLEAN,
    revised_score NUMERIC(10, 2),
    reason TEXT NOT NULL,
    actor_user_id UUID NOT NULL REFERENCES user_account (id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_grading_spec_lab ON ai_grading_specification (lab_id);
CREATE INDEX IF NOT EXISTS idx_ai_grading_run_lab ON ai_grading_run (lab_id);
CREATE INDEX IF NOT EXISTS idx_ai_grading_result_run ON ai_grading_criterion_result (run_id);
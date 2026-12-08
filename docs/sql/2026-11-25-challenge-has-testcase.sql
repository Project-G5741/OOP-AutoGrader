-- Operator-run migration: add has_testcase so Operational Testcase grading can be disabled per challenge.
-- Cloud startup also applies this via ChallengeHasTestcaseSchemaMigrator.

ALTER TABLE challenge
    ADD COLUMN IF NOT EXISTS has_testcase BOOLEAN NOT NULL DEFAULT true;

package com.eiu.capstone.backend.config;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;

/**
 * Removes student AI Learning Assistant and lecturer AI-assisted grading schema
 * from cloud PostgreSQL. Idempotent {@code DROP IF EXISTS} / {@code DROP COLUMN IF EXISTS}.
 */
@Component
@Profile("!desktop & !desktop-lecturer")
public class AiFeaturesRemovalSchemaMigrator {

    private final JdbcTemplate jdbcTemplate;

    public AiFeaturesRemovalSchemaMigrator(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    void dropAiFeaturesSchema() {
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_grading_review_override");
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_grading_criterion_result");
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_grading_run");
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_grading_calibration_example");
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_grading_spec_ai_proposal");
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_grading_analysis_run");
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_grading_specification");
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_feedback_cache");
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_student_credential");
        jdbcTemplate.execute("ALTER TABLE lab DROP COLUMN IF EXISTS ai_enabled");
        jdbcTemplate.execute("ALTER TABLE lab DROP COLUMN IF EXISTS ai_grading_enabled");
    }
}
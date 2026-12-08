package com.eiu.capstone.backend.config;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;

/**
 * Drops leftover student AI Learning Assistant schema on older PostgreSQL databases.
 * Feature removed 2026-11-30; operator mirror: {@code docs/sql/2026-11-30-remove-ai-learning-assistant.sql}.
 */
@Component
@Profile("!desktop & !desktop-lecturer")
public class AiLearningAssistantRemovalSchemaMigrator {

    private final JdbcTemplate jdbcTemplate;

    public AiLearningAssistantRemovalSchemaMigrator(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    void dropAiLearningAssistantSchema() {
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_feedback_cache");
        jdbcTemplate.execute("DROP TABLE IF EXISTS ai_student_credential");
        jdbcTemplate.execute("ALTER TABLE lab DROP COLUMN IF EXISTS ai_enabled");
    }
}

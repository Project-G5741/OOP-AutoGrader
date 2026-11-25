package com.eiu.capstone.backend.config;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;

/**
 * Adds {@code challenge.has_testcase} on older PostgreSQL databases.
 * Desktop practice creates the column through Hibernate {@code ddl-auto: update}.
 */
@Component
@Profile("!desktop & !desktop-lecturer")
public class ChallengeHasTestcaseSchemaMigrator {

    private final JdbcTemplate jdbcTemplate;

    public ChallengeHasTestcaseSchemaMigrator(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    void ensureChallengeHasTestcase() {
        jdbcTemplate.execute("""
                ALTER TABLE challenge
                    ADD COLUMN IF NOT EXISTS has_testcase BOOLEAN NOT NULL DEFAULT true
                """);
    }
}

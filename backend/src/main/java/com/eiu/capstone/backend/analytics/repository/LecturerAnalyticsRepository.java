package com.eiu.capstone.backend.analytics.repository;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;

import org.springframework.stereotype.Repository;

@Repository
public class LecturerAnalyticsRepository {

    /**
     * Roster population: active students enrolled in the lab's quarter, plus active
     * students with lab progress or submissions (covers submitters missing enrollment rows).
     * Subquery form so callers can append JOIN / WHERE clauses safely.
     */
    private static final String ROSTER_STUDENT_BASE = """
            FROM (
                SELECT DISTINCT te.user_id
                FROM term_enrollment te
                JOIN lab l_enr ON l_enr.term_id = te.term_id AND l_enr.id = :labId
                JOIN user_account u_enr ON u_enr.id = te.user_id
                JOIN user_role ur ON ur.user_id = u_enr.id
                JOIN role r ON r.id = ur.role_id
                WHERE u_enr.is_active = true
                  AND LOWER(r.name) = 'student'
                UNION
                SELECT DISTINCT p.user_id
                FROM student_lab_progress p
                JOIN user_account u_p ON u_p.id = p.user_id
                JOIN user_role ur ON ur.user_id = u_p.id
                JOIN role r ON r.id = ur.role_id
                WHERE p.lab_id = :labId
                  AND u_p.is_active = true
                  AND LOWER(r.name) = 'student'
                UNION
                SELECT DISTINCT s.user_id
                FROM lab_submission s
                JOIN user_account u_s ON u_s.id = s.user_id
                JOIN user_role ur ON ur.user_id = u_s.id
                JOIN role r ON r.id = ur.role_id
                WHERE s.lab_id = :labId
                  AND u_s.is_active = true
                  AND LOWER(r.name) = 'student'
            ) roster_ids
            JOIN user_account u ON u.id = roster_ids.user_id
            JOIN lab l ON l.id = :labId
            """;

    @PersistenceContext
    private EntityManager entityManager;

    

    private static final String STUDENT_SEARCH_CLAUSE = """
            AND (
                LOWER(u.full_name) LIKE :search
                OR LOWER(COALESCE(u.student_code, '')) LIKE :search
                OR LOWER(COALESCE(u.teacher_code, '')) LIKE :search
            )
            """;

    private static String normalizeSearch(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        return "%" + search.trim().toLowerCase() + "%";
    }

    private static final String GRADE_OVERVIEW_STUDENT_IDS = """
            SELECT p.user_id FROM student_lab_progress p
            UNION
            SELECT te.user_id
            FROM term_enrollment te
            JOIN lab l ON l.term_id = te.term_id
            UNION
            SELECT DISTINCT s.user_id FROM lab_submission s
            """;

    private static final String CURRENT_TERM_ACTIVE_STUDENT_IDS = """
            SELECT te.user_id
            FROM term_enrollment te
            JOIN user_account u ON u.id = te.user_id
            JOIN user_role ur ON ur.user_id = u.id
            JOIN role r ON r.id = ur.role_id
            WHERE te.term_id = :termId
              AND u.is_active = true
              AND LOWER(r.name) = 'student'
            """;

    /**
     * Active student-only accounts enrolled in the lab's quarter (not lecturers/teachers).
     */
    private static final String ACTIVE_TERM_STUDENTS_FOR_LAB_FROM = """
            FROM term_enrollment te
            JOIN lab l ON l.term_id = te.term_id AND l.id = :labId
            JOIN user_account u ON u.id = te.user_id
            JOIN user_role ur ON ur.user_id = u.id
            JOIN role r ON r.id = ur.role_id
            WHERE u.is_active = true
              AND LOWER(r.name) = 'student'
              AND NOT EXISTS (
                  SELECT 1
                  FROM user_role ur_lect
                  JOIN role r_lect ON r_lect.id = ur_lect.role_id
                  WHERE ur_lect.user_id = u.id
                    AND LOWER(r_lect.name) IN ('lecturer', 'teacher')
              )
            """;

    private static final String QUALIFYING_SCORES_CTE = """
                qualifying_scores AS (
                    SELECT user_id, lab_id, MAX(score) AS score
                    FROM (
                        SELECT s.user_id, s.lab_id, s.score
                        FROM lab_submission s
                        JOIN lab l ON l.id = s.lab_id
                        WHERE l.deadline_date IS NULL
                           OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh')
                        UNION ALL
                        SELECT p.user_id, p.lab_id, p.highest_score
                        FROM student_lab_progress p
                        WHERE p.best_submission_id IS NOT NULL
                          AND NOT EXISTS (
                              SELECT 1
                              FROM lab_submission s_ontime
                              JOIN lab l_ontime ON l_ontime.id = s_ontime.lab_id
                              WHERE s_ontime.user_id = p.user_id
                                AND s_ontime.lab_id = p.lab_id
                                AND (l_ontime.deadline_date IS NULL
                                     OR s_ontime.submitted_at <= ((CAST(l_ontime.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                          )
                    ) q
                    GROUP BY user_id, lab_id
                )""";

    private static final String LAB_DEADLINE_SUBMISSION_FILTER = """
                    (l.deadline_date IS NULL
                     OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                    """;


    /**
     * Count active students whose grade-overview total (average of highest lab scores, missing labs as 0) is below 70.
     */
    private static final String AT_RISK_STUDENT_COUNT = """
            SELECT COUNT(*) FROM (
                WITH lab_total AS (
                    SELECT CAST(COUNT(*) AS numeric) AS lab_count FROM lab
                ),
                roster AS (
                    SELECT DISTINCT u.id
                    FROM user_account u
                    JOIN user_role ur ON ur.user_id = u.id
                    JOIN role r ON r.id = ur.role_id
                    WHERE u.is_active = true
                      AND LOWER(r.name) = 'student'
                      AND u.id IN (
            """ + GRADE_OVERVIEW_STUDENT_IDS + """
                      )
                ),
                """ + QUALIFYING_SCORES_CTE + """
                ,
                student_totals AS (
                    SELECT r.id,
                           CASE WHEN lt.lab_count > 0 THEN
                               (SELECT COALESCE(SUM(COALESCE(qs.score, 0)), 0) / lt.lab_count
                                FROM lab l
                                LEFT JOIN qualifying_scores qs
                                    ON qs.user_id = r.id AND qs.lab_id = l.id)
                           END AS total_score
                    FROM roster r
                    CROSS JOIN lab_total lt
                )
                SELECT id FROM student_totals WHERE total_score < 70
            ) at_risk
            """;

    public Object[] findOverviewMetrics() {
        String sql = """
                SELECT
                    (SELECT COUNT(DISTINCT u.id)
                     FROM user_account u
                     JOIN user_role ur ON ur.user_id = u.id
                     JOIN role r ON r.id = ur.role_id
                     WHERE u.is_active = true AND LOWER(r.name) = 'student') AS active_students,
                    (SELECT COUNT(*) FROM lab) AS total_labs,
                    (SELECT AVG(best.score) FROM (
                        SELECT MAX(s.score) AS score
                        FROM lab_submission s
                        JOIN lab l ON l.id = s.lab_id
                        WHERE l.deadline_date IS NULL
                           OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh')
                        GROUP BY s.user_id, s.lab_id
                    ) best) AS average_score,
                    ("""
                + AT_RISK_STUDENT_COUNT
                + """
                    ) AS at_risk_students,
                    (SELECT COUNT(DISTINCT u.id)
                     FROM user_account u
                     JOIN user_role ur ON ur.user_id = u.id
                     JOIN role r ON r.id = ur.role_id
                     JOIN student_lab_progress p ON p.user_id = u.id
                     WHERE u.is_active = true
                       AND LOWER(r.name) = 'student'
                       AND p.last_submitted_at IS NOT NULL) AS active_submitters
                """;
        Query query = entityManager.createNativeQuery(sql);
        List<?> result = query.getResultList();
        if (result.isEmpty()) {
            return null;
        }
        return (Object[]) result.get(0);
    }

    public Object[] findOverviewMetricsForTerm(UUID termId) {
        String sql = """
                SELECT
                    (SELECT COUNT(DISTINCT u.id)
                     FROM term_enrollment te
                     JOIN user_account u ON u.id = te.user_id
                     JOIN user_role ur ON ur.user_id = u.id
                     JOIN role r ON r.id = ur.role_id
                     WHERE te.term_id = :termId
                       AND u.is_active = true
                       AND LOWER(r.name) = 'student') AS enrolled_students,
                    (SELECT COUNT(*) FROM lab WHERE term_id = :termId) AS total_labs,
                    (SELECT AVG(best.score) FROM (
                        SELECT MAX(s.score) AS score
                        FROM lab_submission s
                        JOIN lab l ON l.id = s.lab_id
                        WHERE l.term_id = :termId
                          AND (l.deadline_date IS NULL
                               OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                        GROUP BY s.user_id, s.lab_id
                    ) best) AS average_score,
                    (SELECT COUNT(*) FROM (
                        WITH lab_total AS (
                            SELECT CAST(COUNT(*) AS numeric) AS lab_count
                            FROM lab
                            WHERE term_id = :termId AND prefix = 'Official'
                        ),
                        grade_students AS (
                            SELECT te.user_id AS id
                            FROM term_enrollment te
                            JOIN user_account u ON u.id = te.user_id
                            JOIN user_role ur ON ur.user_id = u.id
                            JOIN role r ON r.id = ur.role_id
                            WHERE te.term_id = :termId
                              AND u.is_active = true
                              AND LOWER(r.name) = 'student'
                        ),
                        qualifying_scores AS (
                            SELECT user_id, lab_id, MAX(score) AS score
                            FROM (
                                SELECT s.user_id, s.lab_id, s.score
                                FROM lab_submission s
                                JOIN lab l ON l.id = s.lab_id
                                WHERE l.term_id = :termId
                                  AND (l.deadline_date IS NULL
                                       OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                                UNION ALL
                                SELECT p.user_id, p.lab_id, p.highest_score
                                FROM student_lab_progress p
                                JOIN lab l ON l.id = p.lab_id
                                WHERE l.term_id = :termId
                                  AND p.best_submission_id IS NOT NULL
                                  AND NOT EXISTS (
                                      SELECT 1
                                      FROM lab_submission s_ontime
                                      JOIN lab l_ontime ON l_ontime.id = s_ontime.lab_id
                                      WHERE s_ontime.user_id = p.user_id
                                        AND s_ontime.lab_id = p.lab_id
                                        AND (l_ontime.deadline_date IS NULL
                                             OR s_ontime.submitted_at <= ((CAST(l_ontime.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                                  )
                            ) q
                            GROUP BY user_id, lab_id
                        ),
                        student_totals AS (
                            SELECT gs.id,
                                   CASE WHEN lt.lab_count > 0 THEN
                                       (SELECT COALESCE(SUM(COALESCE(qs.score, 0)), 0) / lt.lab_count
                                        FROM lab l
                                        LEFT JOIN qualifying_scores qs
                                            ON qs.user_id = gs.id AND qs.lab_id = l.id
                                        WHERE l.term_id = :termId AND l.prefix = 'Official')
                                   END AS total_score
                            FROM grade_students gs
                            CROSS JOIN lab_total lt
                        )
                        SELECT id FROM student_totals WHERE total_score < 50
                    ) at_risk) AS at_risk_students,
                    (SELECT COUNT(DISTINCT u.id)
                     FROM term_enrollment te
                     JOIN user_account u ON u.id = te.user_id
                     JOIN user_role ur ON ur.user_id = u.id
                     JOIN role r ON r.id = ur.role_id
                     JOIN lab l ON l.term_id = te.term_id
                     WHERE te.term_id = :termId
                       AND u.is_active = true
                       AND LOWER(r.name) = 'student'
                       AND EXISTS (
                           SELECT 1
                           FROM lab_submission s
                           WHERE s.user_id = u.id
                             AND s.lab_id = l.id
                             AND (l.deadline_date IS NULL
                                  OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                       )) AS active_submitters
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("termId", termId);
        List<?> result = query.getResultList();
        if (result.isEmpty()) {
            return null;
        }
        return (Object[]) result.get(0);
    }

    /**
     * Active students enrolled in the term. {@code total_score} is the Score total:
     * average of Official labs only; a missing Official lab counts as 0.
     */
    public List<Object[]> findOverviewStudentsForTerm(UUID termId) {
        String sql = """
                WITH lab_total AS (
                    SELECT CAST(COUNT(*) AS numeric) AS lab_count
                    FROM lab
                    WHERE term_id = :termId AND prefix = 'Official'
                ),
                grade_students AS (
                    SELECT DISTINCT u.id,
                           u.full_name,
                           COALESCE(u.student_code, u.teacher_code) AS student_code
                    FROM term_enrollment te
                    JOIN user_account u ON u.id = te.user_id
                    JOIN user_role ur ON ur.user_id = u.id
                    JOIN role r ON r.id = ur.role_id
                    WHERE te.term_id = :termId
                      AND u.is_active = true
                      AND LOWER(r.name) = 'student'
                ),
                qualifying_scores AS (
                    SELECT user_id, lab_id, MAX(score) AS score
                    FROM (
                        SELECT s.user_id, s.lab_id, s.score
                        FROM lab_submission s
                        JOIN lab l ON l.id = s.lab_id
                        WHERE l.term_id = :termId
                          AND (l.deadline_date IS NULL
                               OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                        UNION ALL
                        SELECT p.user_id, p.lab_id, p.highest_score
                        FROM student_lab_progress p
                        JOIN lab l ON l.id = p.lab_id
                        WHERE l.term_id = :termId
                          AND p.best_submission_id IS NOT NULL
                          AND NOT EXISTS (
                              SELECT 1
                              FROM lab_submission s_ontime
                              JOIN lab l_ontime ON l_ontime.id = s_ontime.lab_id
                              WHERE s_ontime.user_id = p.user_id
                                AND s_ontime.lab_id = p.lab_id
                                AND (l_ontime.deadline_date IS NULL
                                     OR s_ontime.submitted_at <= ((CAST(l_ontime.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                          )
                    ) q
                    GROUP BY user_id, lab_id
                )
                SELECT gs.id,
                       gs.full_name,
                       gs.student_code,
                       CASE WHEN lt.lab_count > 0 THEN
                           (SELECT COALESCE(SUM(COALESCE(qs.score, 0)), 0) / lt.lab_count
                            FROM lab l
                            LEFT JOIN qualifying_scores qs
                                ON qs.user_id = gs.id AND qs.lab_id = l.id
                            WHERE l.term_id = :termId AND l.prefix = 'Official')
                       END AS total_score
                FROM grade_students gs
                CROSS JOIN lab_total lt
                ORDER BY gs.full_name ASC
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("termId", termId);
        return query.getResultList();
    }

    public List<Object[]> findOverviewLabsForTerm(UUID termId) {
        String sql = """
                SELECT l.id,
                       l.name,
                       (SELECT AVG(best.score) FROM (
                           SELECT MAX(s.score) AS score
                           FROM lab_submission s
                           WHERE s.lab_id = l.id
                             AND (l.deadline_date IS NULL
                                  OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                           GROUP BY s.user_id
                       ) best) AS average_score,
                       (SELECT COUNT(DISTINCT s.user_id)
                        FROM lab_submission s
                        WHERE s.lab_id = l.id
                          AND (l.deadline_date IS NULL
                               OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                       ) AS students_submitted
                FROM lab l
                WHERE l.term_id = :termId
                ORDER BY l.name ASC
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("termId", termId);
        return query.getResultList();
    }

    /** Best qualifying score per student per lab — the rows averaged on the overview card. */
    public List<Object[]> findOverviewScoreRowsForTerm(UUID termId) {
        String sql = """
                SELECT u.id,
                       u.full_name,
                       COALESCE(u.student_code, u.teacher_code) AS student_code,
                       l.id,
                       l.name,
                       MAX(q.score) AS score
                FROM (
                    SELECT s.user_id, s.lab_id, s.score
                    FROM lab_submission s
                    JOIN lab l ON l.id = s.lab_id
                    WHERE l.term_id = :termId
                      AND (l.deadline_date IS NULL
                           OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                    UNION ALL
                    SELECT p.user_id, p.lab_id, p.highest_score
                    FROM student_lab_progress p
                    JOIN lab l ON l.id = p.lab_id
                    WHERE l.term_id = :termId
                      AND p.best_submission_id IS NOT NULL
                      AND NOT EXISTS (
                          SELECT 1
                          FROM lab_submission s_ontime
                          JOIN lab l_ontime ON l_ontime.id = s_ontime.lab_id
                          WHERE s_ontime.user_id = p.user_id
                            AND s_ontime.lab_id = p.lab_id
                            AND (l_ontime.deadline_date IS NULL
                                 OR s_ontime.submitted_at <= ((CAST(l_ontime.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                      )
                ) q
                JOIN user_account u ON u.id = q.user_id
                JOIN lab l ON l.id = q.lab_id
                GROUP BY u.id, u.full_name, COALESCE(u.student_code, u.teacher_code), l.id, l.name
                ORDER BY u.full_name ASC, l.name ASC
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("termId", termId);
        return query.getResultList();
    }

    public List<Object[]> findRecentSubmissions(int limit) {
        String sql = """
                SELECT u.full_name,
                       COALESCE(u.student_code, u.teacher_code),
                       l.name,
                       s.score,
                       s.attempt_number,
                       s.submitted_at
                FROM lab_submission s
                JOIN user_account u ON s.user_id = u.id
                JOIN lab l ON s.lab_id = l.id
                ORDER BY s.submitted_at DESC
                LIMIT :limit
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("limit", limit);
        return query.getResultList();
    }

    public List<Object[]> findRecentSubmissionsForTerm(UUID termId, int limit) {
        String sql = """
                SELECT u.full_name,
                       COALESCE(u.student_code, u.teacher_code),
                       l.name,
                       s.score,
                       s.attempt_number,
                       s.submitted_at
                FROM lab_submission s
                JOIN user_account u ON s.user_id = u.id
                JOIN lab l ON s.lab_id = l.id
                WHERE l.term_id = :termId
                ORDER BY s.submitted_at DESC
                LIMIT :limit
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("termId", termId);
        query.setParameter("limit", limit);
        return query.getResultList();
    }

    public long countEnrolledStudentsForLab(UUID labId) {
        return countEnrolledStudentsForLab(labId, null);
    }

    public long countEnrolledStudentsForLab(UUID labId, String search) {
        String normalized = normalizeSearch(search);
        String sql = "SELECT COUNT(DISTINCT u.id) " + ROSTER_STUDENT_BASE;
        if (normalized != null) {
            sql += STUDENT_SEARCH_CLAUSE;
        }
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labId", labId);
        if (normalized != null) {
            query.setParameter("search", normalized);
        }
        Object result = query.getSingleResult();
        return result == null ? 0L : ((Number) result).longValue();
    }

    /** Count roster students who have at least one lab submission (optional name/code search). */
    public long countSubmittedStudentsForLab(UUID labId, String search) {
        String normalized = normalizeSearch(search);
        String sql = "SELECT COUNT(DISTINCT u.id) " + ROSTER_STUDENT_BASE + """
                WHERE (
                    EXISTS (
                        SELECT 1 FROM lab_submission s
                        JOIN lab l2 ON l2.id = s.lab_id
                        WHERE s.lab_id = :labId AND s.user_id = u.id
                          AND (l2.deadline_date IS NULL
                               OR s.submitted_at <= ((CAST(l2.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                    )
                    OR EXISTS (
                        SELECT 1 FROM student_lab_progress p
                        WHERE p.lab_id = :labId AND p.user_id = u.id AND p.best_submission_id IS NOT NULL
                    )
                )
                """;
        if (normalized != null) {
            sql += STUDENT_SEARCH_CLAUSE;
        }
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labId", labId);
        if (normalized != null) {
            query.setParameter("search", normalized);
        }
        Object result = query.getSingleResult();
        return result == null ? 0L : ((Number) result).longValue();
    }

    public long countActiveEnrolledStudentsForLab(UUID labId) {
        String sql = "SELECT COUNT(DISTINCT u.id) " + ACTIVE_TERM_STUDENTS_FOR_LAB_FROM;
        return singleLong(sql, Map.of("labId", labId));
    }

    /** Enrolled quarter students with an on-time lab score (or a stored on-time highest). */
    public long countActiveStudentsSubmittedForLab(UUID labId) {
        String sql = "SELECT COUNT(DISTINCT u.id) " + ACTIVE_TERM_STUDENTS_FOR_LAB_FROM + """
                AND (
                    EXISTS (
                        SELECT 1
                        FROM lab_submission s
                        JOIN lab lab_row ON lab_row.id = s.lab_id
                        WHERE s.user_id = u.id AND s.lab_id = :labId
                          AND (lab_row.deadline_date IS NULL
                               OR s.submitted_at <= ((CAST(lab_row.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                    )
                    OR EXISTS (
                        SELECT 1
                        FROM student_lab_progress p
                        WHERE p.user_id = u.id AND p.lab_id = :labId AND p.best_submission_id IS NOT NULL
                    )
                )
                """;
        return singleLong(sql, Map.of("labId", labId));
    }

    /**
     * Lifetime uploads for this lab: sum of each student's highest {@code attempt_number}.
     * Retention deletes older rows and may leave {@code attempts_count} equal to the retained
     * row count, so this does not sum {@code student_lab_progress.attempts_count}.
     */
    public long sumAttemptsCountForLab(UUID labId) {
        String sql = """
                SELECT COALESCE(SUM(student_attempts.max_attempt), 0)
                FROM (
                    SELECT MAX(s.attempt_number) AS max_attempt
                    FROM lab_submission s
                    WHERE s.lab_id = :labId
                    GROUP BY s.user_id
                ) student_attempts
                """;
        return singleLong(sql, Map.of("labId", labId));
    }

    public Object[] findLabStatisticsSummary(UUID labId) {
        String sql = """
                WITH qualifying AS (
                    SELECT user_id, MAX(score) AS score
                    FROM (
                        SELECT s.user_id, s.score
                        FROM lab_submission s
                        JOIN lab l ON l.id = s.lab_id
                        WHERE s.lab_id = :labId
                          AND (l.deadline_date IS NULL
                               OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                        UNION ALL
                        SELECT p.user_id, p.highest_score
                        FROM student_lab_progress p
                        WHERE p.lab_id = :labId
                          AND p.best_submission_id IS NOT NULL
                          AND NOT EXISTS (
                              SELECT 1
                              FROM lab_submission s_ontime
                              JOIN lab l_ontime ON l_ontime.id = s_ontime.lab_id
                              WHERE s_ontime.user_id = p.user_id
                                AND s_ontime.lab_id = p.lab_id
                                AND (l_ontime.deadline_date IS NULL
                                     OR s_ontime.submitted_at <= ((CAST(l_ontime.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                          )
                    ) q
                    GROUP BY user_id
                )
                SELECT l.id,
                       l.name,
                       stats.avg_score,
                       stats.max_score,
                       stats.min_score,
                       (SELECT COUNT(*) FROM lab_submission s WHERE s.lab_id = l.id)
                FROM lab l
                LEFT JOIN LATERAL (
                    SELECT AVG(q.score) AS avg_score,
                           MAX(q.score) AS max_score,
                           MIN(q.score) AS min_score
                    FROM qualifying q
                ) stats ON true
                WHERE l.id = :labId
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labId", labId);
        List<?> result = query.getResultList();
        if (result.isEmpty()) {
            return null;
        }
        return (Object[]) result.get(0);
    }

    public List<Object[]> findGradeDistribution(UUID labId) {
        String sql = """
                WITH qualifying AS (
                    SELECT user_id, MAX(score) AS score
                    FROM (
                        SELECT s.user_id, s.score
                        FROM lab_submission s
                        JOIN lab l ON l.id = s.lab_id
                        WHERE s.lab_id = :labId
                          AND (l.deadline_date IS NULL
                               OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                        UNION ALL
                        SELECT p.user_id, p.highest_score
                        FROM student_lab_progress p
                        WHERE p.lab_id = :labId
                          AND p.best_submission_id IS NOT NULL
                          AND NOT EXISTS (
                              SELECT 1
                              FROM lab_submission s_ontime
                              JOIN lab l_ontime ON l_ontime.id = s_ontime.lab_id
                              WHERE s_ontime.user_id = p.user_id
                                AND s_ontime.lab_id = p.lab_id
                                AND (l_ontime.deadline_date IS NULL
                                     OR s_ontime.submitted_at <= ((CAST(l_ontime.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                          )
                    ) q
                    GROUP BY user_id
                )
                SELECT CASE
                         WHEN q.score < 50 THEN '0-49'
                         WHEN q.score < 70 THEN '50-69'
                         WHEN q.score < 85 THEN '70-84'
                         ELSE '85-100'
                       END AS score_range,
                       COUNT(*) AS bucket_count
                FROM qualifying q
                GROUP BY score_range
                ORDER BY score_range
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labId", labId);
        return query.getResultList();
    }

    public List<Object[]> findLabStudentRoster(UUID labId, String sortColumn, String sortDirection, int offset, int pageSize) {
        return findLabStudentRoster(labId, sortColumn, sortDirection, offset, pageSize, null);
    }

    public List<Object[]> findLabStudentRoster(UUID labId, String sortColumn, String sortDirection, int offset, int pageSize, String search) {
        return findLabStudentRosterInternal(labId, sortColumn, sortDirection, offset, pageSize, null, null, search);
    }

    public List<Object[]> findLabStudentRosterAfter(UUID labId,
                                                  String sortColumn,
                                                  String sortDirection,
                                                  String afterName,
                                                  UUID afterId,
                                                  int pageSize) {
        return findLabStudentRosterInternal(labId, sortColumn, sortDirection, 0, pageSize, afterName, afterId, null);
    }

    public List<Object[]> findLabStudentRosterExport(UUID labId, String sortColumn, String sortDirection) {
        return findLabStudentRosterInternal(labId, sortColumn, sortDirection, 0, Integer.MAX_VALUE, null, null, null);
    }

    private static String formatRosterOrderBy(String sortColumn, String sortDirection) {
        if ("p.highest_score".equals(sortColumn) || "qb.score".equals(sortColumn)) {
            return "qb.score " + sortDirection + " NULLS LAST";
        }
        return sortColumn + " " + sortDirection;
    }

    private List<Object[]> findLabStudentRosterInternal(UUID labId,
                                                        String sortColumn,
                                                        String sortDirection,
                                                        int offset,
                                                        int pageSize,
                                                        String afterName,
                                                        UUID afterId,
                                                        String search) {
        String normalizedSearch = normalizeSearch(search);
        String searchClause = normalizedSearch == null ? "" : STUDENT_SEARCH_CLAUSE;
        String keysetClause = "";
        if (afterName != null && afterId != null) {
            keysetClause = """
                    AND (
                        %s > :afterName
                        OR (%s = :afterName AND u.id > :afterId)
                    )
                    """.formatted(sortColumn, sortColumn);
        }

        String sql = """
                WITH qualifying_best AS (
                    SELECT user_id, MAX(score) AS score
                    FROM (
                        SELECT s.user_id, s.score
                        FROM lab_submission s
                        JOIN lab l ON l.id = s.lab_id
                        WHERE s.lab_id = :labId
                          AND (l.deadline_date IS NULL
                               OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                        UNION ALL
                        SELECT p.user_id, p.highest_score
                        FROM student_lab_progress p
                        WHERE p.lab_id = :labId
                          AND p.best_submission_id IS NOT NULL
                          AND NOT EXISTS (
                              SELECT 1
                              FROM lab_submission s_ontime
                              JOIN lab l_ontime ON l_ontime.id = s_ontime.lab_id
                              WHERE s_ontime.user_id = p.user_id
                                AND s_ontime.lab_id = p.lab_id
                                AND (l_ontime.deadline_date IS NULL
                                     OR s_ontime.submitted_at <= ((CAST(l_ontime.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                          )
                    ) q
                    GROUP BY user_id
                ),
                on_time_best AS (
                    SELECT DISTINCT ON (s.user_id)
                           s.user_id,
                           s.id,
                           s.attempt_number,
                           s.submitted_at
                    FROM lab_submission s
                    JOIN lab l ON l.id = s.lab_id
                    WHERE s.lab_id = :labId
                      AND (l.deadline_date IS NULL
                           OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                    ORDER BY s.user_id, s.score DESC NULLS LAST, s.submitted_at DESC, s.attempt_number DESC
                )
                SELECT u.id,
                       u.full_name,
                       COALESCE(u.student_code, u.teacher_code),
                       qb.score,
                       COALESCE(ob.attempt_number, 0),
                       ob.submitted_at,
                       (p.best_submission_id IS NOT NULL) AS best_submission,
                       COALESCE(ob.id, p.best_submission_id) AS submission_id,
                       pillar_sub.mmd_score,
                       pillar_sub.declaration_score,
                       pillar_sub.operational_score
                """ + ROSTER_STUDENT_BASE + """
                LEFT JOIN student_lab_progress p ON p.user_id = u.id AND p.lab_id = l.id
                LEFT JOIN on_time_best ob ON ob.user_id = u.id
                LEFT JOIN lab_submission pillar_sub ON pillar_sub.id = COALESCE(ob.id, p.best_submission_id)
                INNER JOIN qualifying_best qb ON qb.user_id = u.id
                WHERE 1=1
                """ + searchClause + keysetClause + """
                ORDER BY %s
                LIMIT :pageSize OFFSET :offset
                """.formatted(formatRosterOrderBy(sortColumn, sortDirection));
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labId", labId);
        query.setParameter("pageSize", pageSize);
        query.setParameter("offset", offset);
        if (afterName != null && afterId != null) {
            query.setParameter("afterName", afterName);
            query.setParameter("afterId", afterId);
        }
        if (normalizedSearch != null) {
            query.setParameter("search", normalizedSearch);
        }
        return query.getResultList();
    }

    private static final String CHALLENGE_GRADED_SUBMISSION_EXISTS = """
            EXISTS (
                SELECT 1
                FROM submission_challenge_result scr_x
                WHERE scr_x.submission_id = s2.id AND scr_x.challenge_id = :challengeId
            )
            """;

    private static String challengeGradedSubmissionExists(String submissionAlias) {
        return CHALLENGE_GRADED_SUBMISSION_EXISTS.replace("s2.", submissionAlias + ".");
    }

    private static String formatChallengeOrderBy(String sortColumn, String sortDirection) {
        if ("challenge_best.best_score".equals(sortColumn)) {
            return "challenge_best.best_score " + sortDirection + " NULLS LAST";
        }
        return sortColumn + " " + sortDirection;
    }

    /** Count roster students with at least one graded submission for the challenge (deadline-aware). */
    public long countSubmittedStudentsForChallenge(UUID labId, UUID challengeId) {
        String sql = "SELECT COUNT(DISTINCT u.id) " + ROSTER_STUDENT_BASE + """
                WHERE EXISTS (
                    SELECT 1
                    FROM lab_submission s
                    WHERE s.user_id = u.id AND s.lab_id = l.id
                      AND\s""" + LAB_DEADLINE_SUBMISSION_FILTER + """
                      AND\s""" + challengeGradedSubmissionExists("s") + """
                )
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labId", labId);
        query.setParameter("challengeId", challengeId);
        Object result = query.getSingleResult();
        return result == null ? 0L : ((Number) result).longValue();
    }

    public List<Object[]> findChallengeStudentRoster(UUID labId,
                                                     UUID challengeId,
                                                     String sortColumn,
                                                     String sortDirection,
                                                     int offset,
                                                     int pageSize) {
        String sql = """
                SELECT u.id,
                       u.full_name,
                       COALESCE(u.student_code, u.teacher_code),
                       challenge_best.best_score,
                       COALESCE(challenge_attempts.attempt_count, 0),
                       challenge_latest.submitted_at,
                       true AS has_submission,
                       challenge_latest.id AS submission_id,
                       challenge_pillar.mmd_score,
                       challenge_pillar.declaration_score,
                       challenge_pillar.operational_score,
                       challenge_pillar.submission_id AS pillar_submission_id
                """ + ROSTER_STUDENT_BASE + """
                LEFT JOIN LATERAL (
                    SELECT MAX(scr.score) AS best_score
                    FROM lab_submission s
                    LEFT JOIN submission_challenge_result scr
                        ON scr.submission_id = s.id AND scr.challenge_id = :challengeId
                    WHERE s.user_id = u.id AND s.lab_id = l.id
                      AND\s""" + LAB_DEADLINE_SUBMISSION_FILTER + """
                      AND\s""" + challengeGradedSubmissionExists("s") + """
                ) challenge_best ON true
                INNER JOIN LATERAL (
                    SELECT s.id, s.submitted_at
                    FROM lab_submission s
                    WHERE s.user_id = u.id AND s.lab_id = l.id
                      AND\s""" + LAB_DEADLINE_SUBMISSION_FILTER + """
                      AND\s""" + challengeGradedSubmissionExists("s") + """
                    ORDER BY s.attempt_number DESC
                    LIMIT 1
                ) challenge_latest ON true
                LEFT JOIN LATERAL (
                    SELECT COUNT(DISTINCT s2.id) AS attempt_count
                    FROM lab_submission s2
                    WHERE s2.user_id = u.id AND s2.lab_id = l.id
                      AND\s""" + LAB_DEADLINE_SUBMISSION_FILTER.replace("s.", "s2.") + """
                      AND\s""" + CHALLENGE_GRADED_SUBMISSION_EXISTS + """
                ) challenge_attempts ON true
                LEFT JOIN LATERAL (
                    SELECT s.id AS submission_id,
                           scr.mmd_score,
                           scr.declaration_score,
                           scr.operational_score
                    FROM lab_submission s
                    JOIN submission_challenge_result scr
                        ON scr.submission_id = s.id AND scr.challenge_id = :challengeId
                    WHERE s.user_id = u.id AND s.lab_id = l.id
                      AND\s""" + LAB_DEADLINE_SUBMISSION_FILTER + """
                      AND\s""" + challengeGradedSubmissionExists("s") + """
                    ORDER BY scr.score DESC NULLS LAST, s.submitted_at DESC, s.attempt_number DESC
                    LIMIT 1
                ) challenge_pillar ON true
                ORDER BY %s
                LIMIT :pageSize OFFSET :offset
                """.formatted(formatChallengeOrderBy(sortColumn, sortDirection));
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labId", labId);
        query.setParameter("challengeId", challengeId);
        query.setParameter("pageSize", pageSize);
        query.setParameter("offset", offset);
        return query.getResultList();
    }

    public List<Object[]> findLabAttemptHistory(UUID labId, UUID studentId) {
        String sql = """
                SELECT s.attempt_number,
                       s.score,
                       s.submitted_at,
                       s.id,
                       (p.best_submission_id IS NOT NULL AND p.best_submission_id = s.id) AS best_submission
                FROM lab_submission s
                JOIN lab l ON l.id = s.lab_id
                LEFT JOIN student_lab_progress p ON p.user_id = s.user_id AND p.lab_id = s.lab_id
                WHERE s.lab_id = :labId AND s.user_id = :studentId
                ORDER BY s.attempt_number DESC
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labId", labId);
        query.setParameter("studentId", studentId);
        return query.getResultList();
    }

    public String findLabName(UUID labId) {
        String sql = "SELECT l.name FROM lab l WHERE l.id = :labId";
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labId", labId);
        List<?> result = query.getResultList();
        if (result.isEmpty() || result.get(0) == null) {
            return null;
        }
        return result.get(0).toString();
    }

    public List<Object[]> findAllLabsOrdered() {
        String sql = "SELECT l.id, l.name FROM lab l ORDER BY l.name";
        return entityManager.createNativeQuery(sql).getResultList();
    }

    public List<Object[]> findLabsForTermOrdered(UUID termId) {
        String sql = "SELECT l.id, l.name, l.prefix FROM lab l WHERE l.term_id = :termId ORDER BY l.name";
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("termId", termId);
        return query.getResultList();
    }

    public long countGradeOverviewStudents() {
        return countGradeOverviewStudents(null);
    }

    public long countGradeOverviewStudents(String search) {
        String normalized = normalizeSearch(search);
        String sql = """
                SELECT COUNT(*)
                FROM user_account u
                WHERE u.id IN (
                """ + GRADE_OVERVIEW_STUDENT_IDS + """
                )
                """;
        if (normalized != null) {
            sql += STUDENT_SEARCH_CLAUSE;
        }
        Query query = entityManager.createNativeQuery(sql);
        if (normalized != null) {
            query.setParameter("search", normalized);
        }
        Object result = query.getSingleResult();
        return result == null ? 0L : ((Number) result).longValue();
    }

    public long countGradeOverviewStudentsForTerm(UUID termId, String search) {
        String normalized = normalizeSearch(search);
        String sql = """
                SELECT COUNT(*)
                FROM user_account u
                WHERE u.id IN (
                """ + CURRENT_TERM_ACTIVE_STUDENT_IDS + """
                )
                """;
        if (normalized != null) {
            sql += STUDENT_SEARCH_CLAUSE;
        }
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("termId", termId);
        if (normalized != null) {
            query.setParameter("search", normalized);
        }
        Object result = query.getSingleResult();
        return result == null ? 0L : ((Number) result).longValue();
    }

    public List<Object[]> findGradeOverviewStudents(String sortColumn, String sortDirection, UUID sortLabId, int offset, int pageSize) {
        return findGradeOverviewStudents(sortColumn, sortDirection, sortLabId, offset, pageSize, null);
    }

    public List<Object[]> findGradeOverviewStudents(String sortColumn, String sortDirection, UUID sortLabId, int offset, int pageSize, String search) {
        String normalizedSearch = normalizeSearch(search);
        String searchClause = normalizedSearch == null ? "" : STUDENT_SEARCH_CLAUSE;
        String sql = """
                WITH grade_students AS (
                    SELECT u.id, u.full_name, COALESCE(u.student_code, u.teacher_code) AS irn
                    FROM user_account u
                    WHERE u.id IN (
                """ + GRADE_OVERVIEW_STUDENT_IDS + """
                    )
                """ + searchClause + """
                ),
                lab_total AS (
                    SELECT CAST(COUNT(*) AS numeric) AS lab_count FROM lab
                ),
                """ + QUALIFYING_SCORES_CTE + """
                ,
                student_totals AS (
                    SELECT gs.id,
                           gs.full_name,
                           gs.irn,
                           CASE WHEN lt.lab_count > 0 THEN
                               (SELECT COALESCE(SUM(COALESCE(qs.score, 0)), 0) / lt.lab_count
                                FROM lab l
                                LEFT JOIN qualifying_scores qs
                                    ON qs.user_id = gs.id AND qs.lab_id = l.id)
                           END AS total_score
                    FROM grade_students gs
                    CROSS JOIN lab_total lt
                )
                SELECT id, full_name, irn
                FROM student_totals
                ORDER BY %s
                LIMIT :pageSize OFFSET :offset
                """.formatted(formatGradeOverviewOrderBy(sortColumn, sortDirection, sortLabId));
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("pageSize", pageSize);
        query.setParameter("offset", offset);
        if (normalizedSearch != null) {
            query.setParameter("search", normalizedSearch);
        }
        if ("lab_score".equals(sortColumn) && sortLabId != null) {
            query.setParameter("sortLabId", sortLabId);
        }
        return query.getResultList();
    }

    public List<Object[]> findGradeOverviewStudentsForTerm(UUID termId,
            String sortColumn, String sortDirection, UUID sortLabId, int offset, int pageSize, String search) {
        String normalizedSearch = normalizeSearch(search);
        String searchClause = normalizedSearch == null ? "" : STUDENT_SEARCH_CLAUSE;
        String sql = """
                WITH grade_students AS (
                    SELECT u.id, u.full_name, COALESCE(u.student_code, u.teacher_code) AS irn
                    FROM user_account u
                    WHERE u.id IN (
                """ + CURRENT_TERM_ACTIVE_STUDENT_IDS + """
                    )
                """ + searchClause + """
                ),
                lab_total AS (
                    SELECT CAST(COUNT(*) AS numeric) AS lab_count
                    FROM lab
                    WHERE term_id = :termId AND prefix = 'Official'
                ),
                qualifying_scores AS (
                    SELECT user_id, lab_id, MAX(score) AS score
                    FROM (
                        SELECT s.user_id, s.lab_id, s.score
                        FROM lab_submission s
                        JOIN lab l ON l.id = s.lab_id
                        WHERE l.term_id = :termId
                          AND (l.deadline_date IS NULL
                               OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                        UNION ALL
                        SELECT p.user_id, p.lab_id, p.highest_score
                        FROM student_lab_progress p
                        JOIN lab l ON l.id = p.lab_id
                        WHERE l.term_id = :termId
                          AND p.best_submission_id IS NOT NULL
                          AND NOT EXISTS (
                              SELECT 1
                              FROM lab_submission s_ontime
                              JOIN lab l_ontime ON l_ontime.id = s_ontime.lab_id
                              WHERE s_ontime.user_id = p.user_id
                                AND s_ontime.lab_id = p.lab_id
                                AND (l_ontime.deadline_date IS NULL
                                     OR s_ontime.submitted_at <= ((CAST(l_ontime.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                          )
                    ) q
                    GROUP BY user_id, lab_id
                ),
                student_totals AS (
                    SELECT gs.id,
                           gs.full_name,
                           gs.irn,
                           CASE WHEN lt.lab_count > 0 THEN
                               (SELECT COALESCE(SUM(COALESCE(qs.score, 0)), 0) / lt.lab_count
                                FROM lab l
                                LEFT JOIN qualifying_scores qs
                                    ON qs.user_id = gs.id AND qs.lab_id = l.id
                                WHERE l.term_id = :termId AND l.prefix = 'Official')
                           END AS total_score
                    FROM grade_students gs
                    CROSS JOIN lab_total lt
                )
                SELECT id, full_name, irn
                FROM student_totals
                ORDER BY %s
                LIMIT :pageSize OFFSET :offset
                """.formatted(formatGradeOverviewOrderBy(sortColumn, sortDirection, sortLabId));
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("termId", termId);
        query.setParameter("pageSize", pageSize);
        query.setParameter("offset", offset);
        if (normalizedSearch != null) {
            query.setParameter("search", normalizedSearch);
        }
        if ("lab_score".equals(sortColumn) && sortLabId != null) {
            query.setParameter("sortLabId", sortLabId);
        }
        return query.getResultList();
    }

    private static String formatGradeOverviewOrderBy(String sortColumn, String sortDirection, UUID sortLabId) {
        if ("total_score".equals(sortColumn)) {
            return "total_score " + sortDirection + " NULLS LAST, full_name ASC";
        }
        if ("lab_score".equals(sortColumn) && sortLabId != null) {
            return "(SELECT qs.score FROM qualifying_scores qs "
                    + "WHERE qs.user_id = student_totals.id AND qs.lab_id = :sortLabId) "
                    + sortDirection + " NULLS LAST, full_name ASC";
        }
        return sortColumn + " " + sortDirection + ", full_name ASC";
    }

    public List<Object[]> findLabPillarApplicability(List<UUID> labIds) {
        if (labIds == null || labIds.isEmpty()) {
            return List.of();
        }
        String sql = """
                SELECT c.lab_id,
                       BOOL_OR(c.has_mmd),
                       BOOL_OR(c.has_class),
                       BOOL_OR(c.has_testcase AND EXISTS (
                           SELECT 1 FROM testcase t WHERE t.challenge_id = c.id))
                FROM challenge c
                WHERE c.lab_id IN (:labIds)
                GROUP BY c.lab_id
                """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("labIds", labIds);
        return query.getResultList();
    }

    public List<Object[]> findLabScoresForStudents(List<UUID> studentIds) {
        return findLabScoresForStudents(studentIds, null);
    }

    public List<Object[]> findLabScoresForStudents(List<UUID> studentIds, UUID termId) {
        if (studentIds == null || studentIds.isEmpty()) {
            return List.of();
        }
        String termFilter = termId == null ? "" : " AND l.term_id = :termId ";
        String sql = """
                SELECT user_id, lab_id, score, submission_id, mmd_score, declaration_score, operational_score
                FROM (
                    SELECT DISTINCT ON (s.user_id, s.lab_id)
                           s.user_id, s.lab_id, s.score, s.id AS submission_id,
                           s.mmd_score, s.declaration_score, s.operational_score
                    FROM lab_submission s
                    JOIN lab l ON l.id = s.lab_id
                    WHERE s.user_id IN (:studentIds)
                    """ + termFilter + """
                      AND (l.deadline_date IS NULL
                           OR s.submitted_at <= ((CAST(l.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                    ORDER BY s.user_id, s.lab_id, s.score DESC NULLS LAST, s.submitted_at DESC, s.attempt_number DESC
                ) on_time
                UNION ALL
                SELECT p.user_id, p.lab_id, p.highest_score, p.best_submission_id,
                       bs.mmd_score, bs.declaration_score, bs.operational_score
                FROM student_lab_progress p
                JOIN lab l ON l.id = p.lab_id
                LEFT JOIN lab_submission bs ON bs.id = p.best_submission_id
                WHERE p.user_id IN (:studentIds)
                  AND p.best_submission_id IS NOT NULL
                  AND NOT EXISTS (
                      SELECT 1
                      FROM lab_submission s_ontime
                      JOIN lab l_ontime ON l_ontime.id = s_ontime.lab_id
                      WHERE s_ontime.user_id = p.user_id
                        AND s_ontime.lab_id = p.lab_id
                        AND (l_ontime.deadline_date IS NULL
                             OR s_ontime.submitted_at <= ((CAST(l_ontime.deadline_date AS timestamp) + TIME '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh'))
                  )
                """ + termFilter;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("studentIds", studentIds);
        if (termId != null) {
            query.setParameter("termId", termId);
        }
        return query.getResultList();
    }

    private long singleLong(String sql, Map<String, Object> params) {
        Query query = entityManager.createNativeQuery(sql);
        params.forEach(query::setParameter);
        Object result = query.getSingleResult();
        if (result == null) {
            return 0L;
        }
        return ((Number) result).longValue();
    }
}

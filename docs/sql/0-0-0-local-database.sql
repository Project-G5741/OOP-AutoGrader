-- Local PostgreSQL schema (converted from Neon export)
-- Requires PostgreSQL 13+ (gen_random_uuid() is built in).
-- Usage:
--   createdb mydb
--   psql -d mydb -f database_local.sql
-- Removed: Neon-specific roles, GRANTs, neon_auth schema, row level security.

CREATE TYPE "assertion_kind" AS ENUM('RETURN_VALUE', 'FIELD_STATE', 'STDOUT', 'EXCEPTION');
CREATE TYPE "comparison_mode" AS ENUM('EXACT', 'TRIMMED', 'NORMALIZED_WHITESPACE', 'VALUE_ONLY', 'NUMERIC_VALUE');
CREATE TYPE "invocation_kind" AS ENUM('CONSTRUCTOR', 'METHOD');
CREATE TYPE "testcase_result_status" AS ENUM('PASSED', 'FAILED', 'ERROR', 'SKIPPED');
CREATE TYPE "testcase_type" AS ENUM('UNIT', 'COMPOSITION');
CREATE TABLE "academic_years" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"year_label" text NOT NULL CONSTRAINT "academic_years_year_label_key" UNIQUE,
	"start_date" date,
	"end_date" date
);
CREATE TABLE "ai_grading_analysis_run" (
	"id" uuid PRIMARY KEY,
	"lab_id" uuid NOT NULL,
	"status" varchar(32) NOT NULL,
	"material_snapshot_sha256" varchar(64),
	"parser_summary_json" jsonb,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
CREATE TABLE "ai_grading_calibration_example" (
	"id" uuid PRIMARY KEY,
	"specification_id" uuid NOT NULL,
	"label" varchar(32) NOT NULL,
	"source_snapshot_sha256" varchar(64) NOT NULL,
	"expected_result_json" jsonb NOT NULL,
	"lecturer_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE "ai_grading_criterion_result" (
	"id" uuid PRIMARY KEY,
	"run_id" uuid NOT NULL,
	"submission_id" uuid,
	"criterion_id" varchar(64) NOT NULL,
	"passed" boolean,
	"uncertain" boolean DEFAULT false NOT NULL,
	"score_raw" numeric(10, 2),
	"evidence_json" jsonb,
	"advisory_feedback" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE "ai_grading_review_override" (
	"id" uuid PRIMARY KEY,
	"criterion_result_id" uuid NOT NULL,
	"original_passed" boolean,
	"revised_passed" boolean,
	"revised_score" numeric(10, 2),
	"reason" text NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE "ai_grading_run" (
	"id" uuid PRIMARY KEY,
	"lab_id" uuid NOT NULL,
	"specification_id" uuid NOT NULL,
	"rule_engine_version" varchar(64) NOT NULL,
	"shadow_mode" boolean DEFAULT true NOT NULL,
	"status" varchar(32) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
CREATE TABLE "ai_grading_spec_ai_proposal" (
	"id" uuid PRIMARY KEY,
	"analysis_run_id" uuid NOT NULL,
	"model_identifier" varchar(128) NOT NULL,
	"prompt_version" varchar(64) NOT NULL,
	"raw_response" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE "ai_grading_specification" (
	"id" uuid PRIMARY KEY,
	"lab_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"status" varchar(16) NOT NULL,
	"body_json" jsonb NOT NULL,
	"body_sha256" varchar(64) NOT NULL,
	"rule_engine_version" varchar(64) NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uk_ai_grading_spec_lab_version" UNIQUE("lab_id","version")
);
CREATE TABLE "challenge" (
	"id" uuid PRIMARY KEY,
	"name" text NOT NULL,
	"lab_id" uuid NOT NULL,
	"challenge_number" integer NOT NULL,
	"has_mmd" boolean DEFAULT true NOT NULL,
	"weight" integer DEFAULT 1 NOT NULL,
	"class_weight" integer DEFAULT 1 NOT NULL,
	"mmd_weight" integer DEFAULT 1 NOT NULL,
	"testcase_weight" integer DEFAULT 1 NOT NULL,
	"has_class" boolean DEFAULT true NOT NULL,
	"has_testcase" boolean DEFAULT true NOT NULL,
	CONSTRAINT "challenge_lab_id_challenge_number_key" UNIQUE("lab_id","challenge_number"),
	CONSTRAINT "challenge_class_weight_positive" CHECK ((class_weight >= 1)),
	CONSTRAINT "challenge_mmd_weight_positive" CHECK ((mmd_weight >= 1)),
	CONSTRAINT "challenge_testcase_weight_positive" CHECK ((testcase_weight >= 1)),
	CONSTRAINT "challenge_weight_positive" CHECK ((weight >= 1))
);
CREATE TABLE "class_entity" (
	"id" uuid PRIMARY KEY,
	"name" text NOT NULL,
	"challenge_id" uuid NOT NULL,
	"scope" integer NOT NULL,
	"declaring_type" integer NOT NULL,
	"outer_class_id" uuid,
	"is_abstract" boolean DEFAULT false NOT NULL,
	"is_static" boolean DEFAULT false NOT NULL,
	"weight" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "class_entity_weight_positive" CHECK ((weight >= 1))
);
CREATE TABLE "class_relation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"class_id" uuid NOT NULL,
	"target_class_id" uuid NOT NULL,
	"relation_type" integer NOT NULL
);
CREATE TABLE "constructor" (
	"id" uuid PRIMARY KEY,
	"class_id" uuid NOT NULL,
	"constructor_declaration_id" uuid NOT NULL,
	"name" text NOT NULL
);
CREATE TABLE "constructor_declaration" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"scope" integer NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL
);
CREATE TABLE "egg_smash_rate_config" (
	"id" smallint PRIMARY KEY DEFAULT 1,
	"base_crystal_hit_rate" double precision DEFAULT 0.0 NOT NULL,
	"turn6_crystal_hit_rate" double precision DEFAULT 0.0 NOT NULL,
	"turn7_crystal_hit_rate" double precision DEFAULT 0.0 NOT NULL,
	"turn8_crystal_hit_rate" double precision DEFAULT 0.3333333333333333 NOT NULL,
	"turn9_crystal_hit_rate" double precision DEFAULT 1.0 NOT NULL,
	"egg_rate_300" double precision DEFAULT 0.05 NOT NULL,
	"egg_rate_200" double precision DEFAULT 0.15 NOT NULL,
	"egg_rate_100" double precision DEFAULT 0.30 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "egg_smash_rate_config_id_check" CHECK ((id = 1))
);
CREATE TABLE "feedback_attachment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"feedback_item_id" uuid NOT NULL,
	"original_filename" text NOT NULL,
	"stored_content_type" text NOT NULL,
	"byte_size" integer NOT NULL,
	"content" bytea NOT NULL
);
CREATE TABLE "feedback_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"author_irn" text NOT NULL,
	"author_name" text NOT NULL,
	"item_type" text NOT NULL,
	"message" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	"lecturer_response" text,
	"response_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"author_reply_cleared_at" timestamp with time zone,
	CONSTRAINT "feedback_item_status_chk" CHECK ((status = ANY (ARRAY['OPEN'::text, 'RESOLVED'::text]))),
	CONSTRAINT "feedback_item_type_chk" CHECK ((item_type = ANY (ARRAY['BUG'::text, 'CONTRIBUTION'::text])))
);
CREATE TABLE "field" (
	"id" uuid PRIMARY KEY,
	"class_id" uuid NOT NULL,
	"field_declaration_id" uuid NOT NULL,
	"name" text NOT NULL
);
CREATE TABLE "field_declaration" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"data_type" text,
	"scope" integer,
	"is_static" boolean DEFAULT false NOT NULL,
	"is_final" boolean DEFAULT false NOT NULL
);
CREATE TABLE "field_declaration_name_alias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"field_declaration_id" uuid NOT NULL,
	"value" text NOT NULL,
	"order_index" integer NOT NULL,
	CONSTRAINT "field_declaration_name_alias_field_declaration_id_order_ind_key" UNIQUE("field_declaration_id","order_index")
);
CREATE TABLE "field_declaration_type_alias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"field_declaration_id" uuid NOT NULL,
	"value" text,
	"order_index" integer NOT NULL,
	CONSTRAINT "field_declaration_type_alias_field_declaration_id_order_ind_key" UNIQUE("field_declaration_id","order_index")
);
CREATE TABLE "gacha_rate_config" (
	"id" smallint PRIMARY KEY DEFAULT 1,
	"cost_single_points" integer DEFAULT 100 NOT NULL,
	"cost_multi_points" integer DEFAULT 900 NOT NULL,
	"hard_pity_limit" integer DEFAULT 100 NOT NULL,
	"soft_pity_start" integer DEFAULT 80 NOT NULL,
	"direct_legendary_rate" double precision DEFAULT 0.00016666666666666666 NOT NULL,
	"crystal_base_rate" double precision DEFAULT 0.0015 NOT NULL,
	"random_mascot_rate" double precision DEFAULT 0.003 NOT NULL,
	"cashback_rate_300" double precision DEFAULT 0.025 NOT NULL,
	"cashback_rate_150" double precision DEFAULT 0.06 NOT NULL,
	"cashback_rate_60" double precision DEFAULT 0.18 NOT NULL,
	"cashback_rate_20" double precision DEFAULT 0.42 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"point_crystal_rate" double precision DEFAULT 0.0001 NOT NULL,
	CONSTRAINT "gacha_rate_config_id_check" CHECK ((id = 1))
);
CREATE TABLE "holiday_schedule_config" (
	"id" smallint PRIMARY KEY DEFAULT 1,
	"config_json" text DEFAULT '{}' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "holiday_schedule_config_id_check" CHECK ((id = 1))
);
CREATE TABLE "lab" (
	"id" uuid PRIMARY KEY,
	"name" text NOT NULL,
	"term_id" uuid NOT NULL,
	"deadline_date" date,
	"student_visible" boolean DEFAULT true NOT NULL,
	"release_date" date,
	"prefix" varchar(16) DEFAULT 'Official' NOT NULL,
	"ai_grading_enabled" boolean DEFAULT false NOT NULL
);
CREATE TABLE "lab_deadline_email_sent" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"lab_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"threshold_hours" smallint NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lab_deadline_email_sent_lab_id_user_id_threshold_hours_key" UNIQUE("lab_id","user_id","threshold_hours"),
	CONSTRAINT "lab_deadline_email_sent_threshold_hours_check" CHECK ((threshold_hours = ANY (ARRAY[72, 24])))
);
CREATE TABLE "lab_submission" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"lab_id" uuid NOT NULL,
	"attempt_number" integer NOT NULL,
	"score" numeric(6, 2) DEFAULT '0' NOT NULL,
	"submitted_at" timestamp with time zone NOT NULL,
	"desktop_pack_version" varchar(255),
	"mmd_score" numeric(6, 2),
	"declaration_score" numeric(6, 2),
	"operational_score" numeric(6, 2),
	CONSTRAINT "lab_submission_user_lab_attempt_key" UNIQUE("user_id","lab_id","attempt_number")
);
CREATE TABLE "master_data" (
	"id" integer PRIMARY KEY,
	"name" text NOT NULL,
	"category" text DEFAULT 'UNSPECIFIED' NOT NULL
);
CREATE TABLE "method" (
	"id" uuid PRIMARY KEY,
	"class_id" uuid NOT NULL,
	"method_declaration_id" uuid NOT NULL,
	"name" text NOT NULL
);
CREATE TABLE "method_declaration" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"scope" integer NOT NULL,
	"return_type" text NOT NULL,
	"is_static" boolean DEFAULT false NOT NULL,
	"is_abstract" boolean DEFAULT false NOT NULL,
	"is_final" boolean DEFAULT false NOT NULL
);
CREATE TABLE "method_declaration_name_alias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"method_declaration_id" uuid NOT NULL,
	"value" text NOT NULL,
	"order_index" integer NOT NULL,
	CONSTRAINT "method_declaration_name_alias_method_declaration_id_order_i_key" UNIQUE("method_declaration_id","order_index")
);
CREATE TABLE "method_declaration_return_type_alias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"method_declaration_id" uuid NOT NULL,
	"value" text NOT NULL,
	"order_index" integer NOT NULL,
	CONSTRAINT "method_declaration_return_typ_method_declaration_id_order_i_key" UNIQUE("method_declaration_id","order_index")
);
CREATE TABLE "oop_blitz_question" (
	"id" uuid PRIMARY KEY,
	"kind" varchar(16) NOT NULL,
	"difficulty" varchar(16) NOT NULL,
	"prompt" text NOT NULL,
	"code_lines" text NOT NULL,
	"options_json" text DEFAULT '[]' NOT NULL,
	"correct_index" integer NOT NULL,
	"explanation" text NOT NULL,
	"topic" varchar(64),
	"active" boolean DEFAULT true NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
CREATE TABLE "parameter" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"method_id" uuid,
	"constructor_id" uuid,
	"name" text NOT NULL,
	"data_type" text NOT NULL,
	"order_index" integer NOT NULL,
	"is_final" boolean DEFAULT false NOT NULL
);
CREATE TABLE "parameter_name_alias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"parameter_id" uuid NOT NULL,
	"value" text NOT NULL,
	"order_index" integer NOT NULL,
	CONSTRAINT "parameter_name_alias_parameter_id_order_index_key" UNIQUE("parameter_id","order_index")
);
CREATE TABLE "parameter_type_alias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"parameter_id" uuid NOT NULL,
	"value" text NOT NULL,
	"order_index" integer NOT NULL,
	CONSTRAINT "parameter_type_alias_parameter_id_order_index_key" UNIQUE("parameter_id","order_index")
);
CREATE TABLE "password_reset_token" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL CONSTRAINT "password_reset_token_token_hash_key" UNIQUE,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE "role" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL CONSTRAINT "role_name_key" UNIQUE
);
CREATE TABLE "student_daily_streak" (
	"user_id" uuid PRIMARY KEY,
	"streak_count" integer DEFAULT 0 NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"last_completed_on" date,
	"mission_date" date,
	"logged_in" boolean DEFAULT false NOT NULL,
	"submit_count" integer DEFAULT 0 NOT NULL,
	"pet_count" integer DEFAULT 0 NOT NULL,
	"awarded_today" boolean DEFAULT false NOT NULL,
	"streak_broken" boolean DEFAULT false NOT NULL,
	"saved_streak" integer DEFAULT 0 NOT NULL,
	"restore_year_month" varchar(7),
	"equipped_mascot" varchar(32) DEFAULT 'fox' NOT NULL,
	"gacha_tickets" integer DEFAULT 0 NOT NULL,
	"mission_tickets_awarded" integer DEFAULT 0 NOT NULL,
	"gacha_launch_gift" boolean DEFAULT false NOT NULL,
	"crystals" integer DEFAULT 0 NOT NULL,
	"gacha_pity_count" integer DEFAULT 0 NOT NULL,
	"gacha_points_pref_date" date,
	"gacha_points_pref_allow" boolean,
	"crystal_sourced_points" integer DEFAULT 0 NOT NULL,
	"egg_smash_pity" integer DEFAULT 0 NOT NULL
);
CREATE TABLE "student_lab_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"lab_id" uuid NOT NULL,
	"highest_score" numeric(6, 2) DEFAULT '0' NOT NULL,
	"attempts_count" integer DEFAULT 0 NOT NULL,
	"best_submission_id" uuid,
	"first_submitted_at" timestamp with time zone,
	"last_submitted_at" timestamp with time zone,
	CONSTRAINT "student_lab_progress_user_lab_key" UNIQUE("user_id","lab_id")
);
CREATE TABLE "student_mascot_practice_revoked_jti" (
	"jti" varchar(64) PRIMARY KEY,
	"revoked_at" timestamp with time zone NOT NULL
);
CREATE TABLE "student_mascot_practice_token" (
	"user_id" uuid PRIMARY KEY,
	"jti" varchar(64) NOT NULL,
	"compact_token" varchar(2048) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
CREATE TABLE "student_mascot_purchase" (
	"user_id" uuid,
	"mascot_id" varchar(32),
	"price_paid" integer NOT NULL,
	"purchased_at" timestamp with time zone NOT NULL,
	CONSTRAINT "student_mascot_purchase_pkey" PRIMARY KEY("user_id","mascot_id")
);
CREATE TABLE "student_notification_dismiss" (
	"user_id" uuid,
	"notif_key" varchar(191),
	"dismissed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "student_notification_dismiss_pkey" PRIMARY KEY("user_id","notif_key")
);
CREATE TABLE "student_notification_read" (
	"user_id" uuid,
	"notif_key" varchar(191),
	"read_at" timestamp with time zone NOT NULL,
	CONSTRAINT "student_notification_read_pkey" PRIMARY KEY("user_id","notif_key")
);
CREATE TABLE "student_oop_blitz_session" (
	"id" uuid PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"play_date" date NOT NULL,
	"mode" varchar(16) NOT NULL,
	"status" varchar(16) NOT NULL,
	"questions_json" text NOT NULL,
	"answers_json" text DEFAULT '[]' NOT NULL,
	"current_index" integer DEFAULT 0 NOT NULL,
	"correct_count" integer DEFAULT 0 NOT NULL,
	"current_combo" integer DEFAULT 0 NOT NULL,
	"max_combo" integer DEFAULT 0 NOT NULL,
	"speed_bonus_total" integer DEFAULT 0 NOT NULL,
	"points_earned" integer DEFAULT 0 NOT NULL,
	"points_credited" integer DEFAULT 0 NOT NULL,
	"question_issued_at" timestamp with time zone,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone
);
CREATE TABLE "submission_challenge_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"submission_id" uuid NOT NULL,
	"challenge_id" uuid NOT NULL,
	"is_correct" boolean DEFAULT false NOT NULL,
	"score" numeric(6, 2) DEFAULT '0' NOT NULL,
	"mmd_outcomes" jsonb,
	"mmd_score" numeric(6, 2),
	"declaration_score" numeric(6, 2),
	"operational_score" numeric(6, 2),
	CONSTRAINT "submission_challenge_result_key" UNIQUE("submission_id","challenge_id")
);
CREATE TABLE "submission_constructor_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"submission_id" uuid NOT NULL,
	"constructor_id" uuid NOT NULL,
	"is_correct" boolean DEFAULT false NOT NULL,
	CONSTRAINT "submission_constructor_result_key" UNIQUE("submission_id","constructor_id")
);
CREATE TABLE "submission_field_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"submission_id" uuid NOT NULL,
	"field_id" uuid NOT NULL,
	"is_correct" boolean DEFAULT false NOT NULL,
	CONSTRAINT "submission_field_result_key" UNIQUE("submission_id","field_id")
);
CREATE TABLE "submission_method_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"submission_id" uuid NOT NULL,
	"method_id" uuid NOT NULL,
	"is_correct" boolean DEFAULT false NOT NULL,
	CONSTRAINT "submission_method_result_key" UNIQUE("submission_id","method_id")
);
CREATE TABLE "submission_plagiarism_fingerprint" (
	"submission_id" uuid PRIMARY KEY,
	"lab_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"git_commit_hashes" text,
	"metadata_canonical" text,
	"file_hashes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE "submission_plagiarism_match" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"lab_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"other_submission_id" uuid NOT NULL,
	"git_match" boolean DEFAULT false NOT NULL,
	"metadata_match" boolean DEFAULT false NOT NULL,
	"hash_similarity" numeric(5, 2) DEFAULT '0' NOT NULL,
	"flagged" boolean DEFAULT false NOT NULL,
	CONSTRAINT "submission_plagiarism_match_submission_id_other_submission__key" UNIQUE("submission_id","other_submission_id")
);
CREATE TABLE "submission_relation_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"submission_id" uuid NOT NULL,
	"class_relation_id" uuid NOT NULL,
	"is_correct" boolean DEFAULT false NOT NULL,
	CONSTRAINT "submission_relation_result_key" UNIQUE("submission_id","class_relation_id")
);
CREATE TABLE "submission_testcase_assertion_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"submission_testcase_result_id" uuid NOT NULL,
	"testcase_assertion_id" uuid NOT NULL,
	"result" testcase_result_status NOT NULL,
	"actual_value" jsonb,
	"feedback" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "submission_testcase_assertion_result_key" UNIQUE("submission_testcase_result_id","testcase_assertion_id")
);
CREATE TABLE "submission_testcase_result" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"submission_id" uuid NOT NULL,
	"testcase_id" uuid NOT NULL,
	"result" testcase_result_status NOT NULL,
	"feedback" text,
	"input_display" text,
	"expected_display" text,
	"actual_display" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "submission_testcase_result_key" UNIQUE("submission_id","testcase_id")
);
CREATE TABLE "term" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"academic_year_id" uuid NOT NULL,
	"term_number" integer NOT NULL,
	"start_date" date,
	"end_date" date,
	"is_current" boolean DEFAULT false NOT NULL
);
CREATE TABLE "term_enrollment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"term_id" uuid NOT NULL,
	CONSTRAINT "term_enrollment_user_term_key" UNIQUE("user_id","term_id")
);
CREATE TABLE "testcase" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"challenge_id" uuid NOT NULL,
	"testcase_type" testcase_type NOT NULL,
	"name" text NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"is_hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE "testcase_assertion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"testcase_id" uuid NOT NULL,
	"invocation_id" uuid,
	"assertion_kind" assertion_kind NOT NULL,
	"field_id" uuid,
	"expected_value" jsonb NOT NULL,
	"comparison_mode" comparison_mode DEFAULT 'EXACT' NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "testcase_assertion_field_check" CHECK ((((assertion_kind = 'FIELD_STATE'::assertion_kind) AND (field_id IS NOT NULL)) OR ((assertion_kind <> 'FIELD_STATE'::assertion_kind) AND (field_id IS NULL))))
);
CREATE TABLE "testcase_invocation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"testcase_id" uuid NOT NULL,
	"invocation_kind" invocation_kind NOT NULL,
	"constructor_id" uuid,
	"method_id" uuid,
	"params" jsonb DEFAULT '[]' NOT NULL,
	"receiver_constructor_id" uuid,
	"receiver_params" jsonb DEFAULT '[]' NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"instance_name" text,
	"dispatch_class_id" uuid,
	"repeat_count" integer NOT NULL,
	CONSTRAINT "testcase_invocation_testcase_id_order_index_key" UNIQUE("testcase_id","order_index"),
	CONSTRAINT "testcase_invocation_kind_check" CHECK ((((invocation_kind = 'CONSTRUCTOR'::invocation_kind) AND (method_id IS NULL) AND ((constructor_id IS NOT NULL) OR ((constructor_id IS NULL) AND (dispatch_class_id IS NOT NULL)))) OR ((invocation_kind = 'METHOD'::invocation_kind) AND (method_id IS NOT NULL) AND (constructor_id IS NULL))))
);
CREATE TABLE "user_account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"student_code" text CONSTRAINT "user_account_student_code_key" UNIQUE,
	"teacher_code" text CONSTRAINT "user_account_teacher_code_key" UNIQUE,
	"full_name" text NOT NULL,
	"email" text NOT NULL CONSTRAINT "user_account_email_key" UNIQUE,
	"password_hash" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"session_version" integer DEFAULT 0 NOT NULL,
	"create_at" timestamp with time zone
);
CREATE TABLE "user_role" (
	"user_id" uuid,
	"role_id" uuid,
	CONSTRAINT "user_role_pkey" PRIMARY KEY("user_id","role_id")
);
CREATE TABLE "weekly_ranking_entry" (
	"week_end" timestamp with time zone,
	"user_id" uuid,
	"rank" integer NOT NULL,
	"total" numeric(10, 2) NOT NULL,
	"gift_points" integer NOT NULL,
	"gift_tickets" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "weekly_ranking_entry_pkey" PRIMARY KEY("week_end","user_id")
);
CREATE TABLE "weekly_ranking_week" (
	"week_end" timestamp with time zone PRIMARY KEY,
	"paid_at" timestamp with time zone
);
CREATE INDEX "idx_ai_grading_result_run" ON "ai_grading_criterion_result" ("run_id");
CREATE INDEX "idx_ai_grading_run_lab" ON "ai_grading_run" ("lab_id");
CREATE INDEX "idx_ai_grading_spec_lab" ON "ai_grading_specification" ("lab_id");
CREATE INDEX "idx_feedback_attachment_item" ON "feedback_attachment" ("feedback_item_id");
CREATE INDEX "idx_feedback_item_status_created" ON "feedback_item" ("status","created_at");
CREATE INDEX "idx_lab_deadline_email_sent_lab_threshold" ON "lab_deadline_email_sent" ("lab_id","threshold_hours");
CREATE INDEX "idx_lab_submission_submitted_at_desc" ON "lab_submission" ("submitted_at");
CREATE INDEX "idx_master_data_category" ON "master_data" ("category");
CREATE INDEX "idx_oop_blitz_question_active_diff" ON "oop_blitz_question" ("active","difficulty");
CREATE INDEX "idx_password_reset_token_expires_at" ON "password_reset_token" ("expires_at");
CREATE INDEX "idx_password_reset_token_user_id" ON "password_reset_token" ("user_id");
CREATE INDEX "idx_slp_active_submitters" ON "student_lab_progress" ("user_id");
CREATE UNIQUE INDEX "student_mascot_practice_token_jti_idx" ON "student_mascot_practice_token" ("jti");
CREATE INDEX "idx_oop_blitz_user_date" ON "student_oop_blitz_session" ("user_id","play_date");
CREATE UNIQUE INDEX "uq_oop_blitz_active_user" ON "student_oop_blitz_session" ("user_id");
CREATE INDEX "idx_plagiarism_fingerprint_lab_user" ON "submission_plagiarism_fingerprint" ("lab_id","user_id");
CREATE INDEX "idx_plagiarism_match_lab_flagged" ON "submission_plagiarism_match" ("lab_id","flagged");
CREATE INDEX "idx_plagiarism_match_other" ON "submission_plagiarism_match" ("other_submission_id");
CREATE INDEX "idx_plagiarism_match_submission" ON "submission_plagiarism_match" ("submission_id");
CREATE INDEX "idx_staresult_str_id" ON "submission_testcase_assertion_result" ("submission_testcase_result_id");
CREATE INDEX "idx_str_submission_id" ON "submission_testcase_result" ("submission_id");
CREATE INDEX "idx_str_testcase_id" ON "submission_testcase_result" ("testcase_id");
CREATE INDEX "idx_term_is_current" ON "term" ("is_current");
CREATE INDEX "idx_term_enrollment_term_id" ON "term_enrollment" ("term_id");
CREATE INDEX "idx_testcase_challenge_id" ON "testcase" ("challenge_id");
CREATE INDEX "idx_testcase_assertion_testcase_id" ON "testcase_assertion" ("testcase_id");
CREATE INDEX "idx_testcase_invocation_testcase_id" ON "testcase_invocation" ("testcase_id");
ALTER TABLE "ai_grading_analysis_run" ADD CONSTRAINT "ai_grading_analysis_run_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "lab"("id") ON DELETE CASCADE;
ALTER TABLE "ai_grading_calibration_example" ADD CONSTRAINT "ai_grading_calibration_example_specification_id_fkey" FOREIGN KEY ("specification_id") REFERENCES "ai_grading_specification"("id") ON DELETE CASCADE;
ALTER TABLE "ai_grading_criterion_result" ADD CONSTRAINT "ai_grading_criterion_result_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "ai_grading_run"("id") ON DELETE CASCADE;
ALTER TABLE "ai_grading_criterion_result" ADD CONSTRAINT "ai_grading_criterion_result_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lab_submission"("id") ON DELETE SET NULL;
ALTER TABLE "ai_grading_review_override" ADD CONSTRAINT "ai_grading_review_override_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "user_account"("id");
ALTER TABLE "ai_grading_review_override" ADD CONSTRAINT "ai_grading_review_override_criterion_result_id_fkey" FOREIGN KEY ("criterion_result_id") REFERENCES "ai_grading_criterion_result"("id") ON DELETE CASCADE;
ALTER TABLE "ai_grading_run" ADD CONSTRAINT "ai_grading_run_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "lab"("id") ON DELETE CASCADE;
ALTER TABLE "ai_grading_run" ADD CONSTRAINT "ai_grading_run_specification_id_fkey" FOREIGN KEY ("specification_id") REFERENCES "ai_grading_specification"("id");
ALTER TABLE "ai_grading_specification" ADD CONSTRAINT "ai_grading_specification_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "user_account"("id");
ALTER TABLE "ai_grading_specification" ADD CONSTRAINT "ai_grading_specification_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "lab"("id") ON DELETE CASCADE;
ALTER TABLE "challenge" ADD CONSTRAINT "challenge_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "lab"("id");
ALTER TABLE "class_entity" ADD CONSTRAINT "class_entity_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenge"("id");
ALTER TABLE "class_entity" ADD CONSTRAINT "class_entity_declaring_type_fkey" FOREIGN KEY ("declaring_type") REFERENCES "master_data"("id");
ALTER TABLE "class_entity" ADD CONSTRAINT "class_entity_outer_class_id_fkey" FOREIGN KEY ("outer_class_id") REFERENCES "class_entity"("id") ON DELETE CASCADE;
ALTER TABLE "class_entity" ADD CONSTRAINT "class_entity_scope_fkey" FOREIGN KEY ("scope") REFERENCES "master_data"("id");
ALTER TABLE "class_relation" ADD CONSTRAINT "class_relation_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "class_entity"("id");
ALTER TABLE "class_relation" ADD CONSTRAINT "class_relation_relation_type_fkey" FOREIGN KEY ("relation_type") REFERENCES "master_data"("id");
ALTER TABLE "class_relation" ADD CONSTRAINT "class_relation_target_class_id_fkey" FOREIGN KEY ("target_class_id") REFERENCES "class_entity"("id");
ALTER TABLE "constructor" ADD CONSTRAINT "constructor_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "class_entity"("id");
ALTER TABLE "constructor" ADD CONSTRAINT "constructor_constructor_declaration_id_fkey" FOREIGN KEY ("constructor_declaration_id") REFERENCES "constructor_declaration"("id");
ALTER TABLE "constructor_declaration" ADD CONSTRAINT "constructor_declaration_scope_fkey" FOREIGN KEY ("scope") REFERENCES "master_data"("id");
ALTER TABLE "feedback_attachment" ADD CONSTRAINT "feedback_attachment_feedback_item_id_fkey" FOREIGN KEY ("feedback_item_id") REFERENCES "feedback_item"("id") ON DELETE CASCADE;
ALTER TABLE "feedback_item" ADD CONSTRAINT "feedback_item_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "field" ADD CONSTRAINT "field_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "class_entity"("id");
ALTER TABLE "field" ADD CONSTRAINT "field_field_declaration_id_fkey" FOREIGN KEY ("field_declaration_id") REFERENCES "field_declaration"("id");
ALTER TABLE "field_declaration" ADD CONSTRAINT "field_declaration_scope_fkey" FOREIGN KEY ("scope") REFERENCES "master_data"("id");
ALTER TABLE "field_declaration_name_alias" ADD CONSTRAINT "field_declaration_name_alias_field_declaration_id_fkey" FOREIGN KEY ("field_declaration_id") REFERENCES "field_declaration"("id") ON DELETE CASCADE;
ALTER TABLE "field_declaration_type_alias" ADD CONSTRAINT "field_declaration_type_alias_field_declaration_id_fkey" FOREIGN KEY ("field_declaration_id") REFERENCES "field_declaration"("id") ON DELETE CASCADE;
ALTER TABLE "lab" ADD CONSTRAINT "lab_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "term"("id");
ALTER TABLE "lab_deadline_email_sent" ADD CONSTRAINT "lab_deadline_email_sent_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "lab"("id") ON DELETE CASCADE;
ALTER TABLE "lab_deadline_email_sent" ADD CONSTRAINT "lab_deadline_email_sent_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "lab_submission" ADD CONSTRAINT "lab_submission_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "lab"("id");
ALTER TABLE "lab_submission" ADD CONSTRAINT "lab_submission_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id");
ALTER TABLE "method" ADD CONSTRAINT "method_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "class_entity"("id");
ALTER TABLE "method" ADD CONSTRAINT "method_method_declaration_id_fkey" FOREIGN KEY ("method_declaration_id") REFERENCES "method_declaration"("id");
ALTER TABLE "method_declaration" ADD CONSTRAINT "method_declaration_scope_fkey" FOREIGN KEY ("scope") REFERENCES "master_data"("id");
ALTER TABLE "method_declaration_name_alias" ADD CONSTRAINT "method_declaration_name_alias_method_declaration_id_fkey" FOREIGN KEY ("method_declaration_id") REFERENCES "method_declaration"("id") ON DELETE CASCADE;
ALTER TABLE "method_declaration_return_type_alias" ADD CONSTRAINT "method_declaration_return_type_alias_method_declaration_id_fkey" FOREIGN KEY ("method_declaration_id") REFERENCES "method_declaration"("id") ON DELETE CASCADE;
ALTER TABLE "oop_blitz_question" ADD CONSTRAINT "oop_blitz_question_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_account"("id") ON DELETE SET NULL;
ALTER TABLE "parameter" ADD CONSTRAINT "parameter_constructor_id_fkey" FOREIGN KEY ("constructor_id") REFERENCES "constructor"("id");
ALTER TABLE "parameter" ADD CONSTRAINT "parameter_method_id_fkey" FOREIGN KEY ("method_id") REFERENCES "method"("id");
ALTER TABLE "parameter_name_alias" ADD CONSTRAINT "parameter_name_alias_parameter_id_fkey" FOREIGN KEY ("parameter_id") REFERENCES "parameter"("id") ON DELETE CASCADE;
ALTER TABLE "parameter_type_alias" ADD CONSTRAINT "parameter_type_alias_parameter_id_fkey" FOREIGN KEY ("parameter_id") REFERENCES "parameter"("id") ON DELETE CASCADE;
ALTER TABLE "password_reset_token" ADD CONSTRAINT "password_reset_token_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "student_daily_streak" ADD CONSTRAINT "student_daily_streak_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "student_lab_progress" ADD CONSTRAINT "student_lab_progress_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "lab"("id");
ALTER TABLE "student_lab_progress" ADD CONSTRAINT "student_lab_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id");
ALTER TABLE "student_mascot_practice_token" ADD CONSTRAINT "student_mascot_practice_token_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "student_mascot_purchase" ADD CONSTRAINT "student_mascot_purchase_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "student_notification_dismiss" ADD CONSTRAINT "student_notification_dismiss_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "student_notification_read" ADD CONSTRAINT "student_notification_read_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "student_oop_blitz_session" ADD CONSTRAINT "student_oop_blitz_session_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "submission_challenge_result" ADD CONSTRAINT "submission_challenge_result_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenge"("id");
ALTER TABLE "submission_challenge_result" ADD CONSTRAINT "submission_challenge_result_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lab_submission"("id");
ALTER TABLE "submission_constructor_result" ADD CONSTRAINT "submission_constructor_result_constructor_id_fkey" FOREIGN KEY ("constructor_id") REFERENCES "constructor"("id");
ALTER TABLE "submission_constructor_result" ADD CONSTRAINT "submission_constructor_result_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lab_submission"("id");
ALTER TABLE "submission_field_result" ADD CONSTRAINT "submission_field_result_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "field"("id");
ALTER TABLE "submission_field_result" ADD CONSTRAINT "submission_field_result_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lab_submission"("id");
ALTER TABLE "submission_method_result" ADD CONSTRAINT "submission_method_result_method_id_fkey" FOREIGN KEY ("method_id") REFERENCES "method"("id");
ALTER TABLE "submission_method_result" ADD CONSTRAINT "submission_method_result_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lab_submission"("id");
ALTER TABLE "submission_plagiarism_fingerprint" ADD CONSTRAINT "submission_plagiarism_fingerprint_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "lab"("id") ON DELETE CASCADE;
ALTER TABLE "submission_plagiarism_fingerprint" ADD CONSTRAINT "submission_plagiarism_fingerprint_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lab_submission"("id") ON DELETE CASCADE;
ALTER TABLE "submission_plagiarism_fingerprint" ADD CONSTRAINT "submission_plagiarism_fingerprint_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "submission_plagiarism_match" ADD CONSTRAINT "submission_plagiarism_match_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "lab"("id") ON DELETE CASCADE;
ALTER TABLE "submission_plagiarism_match" ADD CONSTRAINT "submission_plagiarism_match_other_submission_id_fkey" FOREIGN KEY ("other_submission_id") REFERENCES "lab_submission"("id") ON DELETE CASCADE;
ALTER TABLE "submission_plagiarism_match" ADD CONSTRAINT "submission_plagiarism_match_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lab_submission"("id") ON DELETE CASCADE;
ALTER TABLE "submission_relation_result" ADD CONSTRAINT "submission_relation_result_class_relation_id_fkey" FOREIGN KEY ("class_relation_id") REFERENCES "class_relation"("id");
ALTER TABLE "submission_relation_result" ADD CONSTRAINT "submission_relation_result_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lab_submission"("id");
ALTER TABLE "submission_testcase_assertion_result" ADD CONSTRAINT "submission_testcase_assertion_result_testcase_assertion_id_fkey" FOREIGN KEY ("testcase_assertion_id") REFERENCES "testcase_assertion"("id") ON DELETE CASCADE;
ALTER TABLE "submission_testcase_assertion_result" ADD CONSTRAINT "submission_testcase_assertion_submission_testcase_result_i_fkey" FOREIGN KEY ("submission_testcase_result_id") REFERENCES "submission_testcase_result"("id") ON DELETE CASCADE;
ALTER TABLE "submission_testcase_result" ADD CONSTRAINT "submission_testcase_result_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lab_submission"("id") ON DELETE CASCADE;
ALTER TABLE "submission_testcase_result" ADD CONSTRAINT "submission_testcase_result_testcase_id_fkey" FOREIGN KEY ("testcase_id") REFERENCES "testcase"("id") ON DELETE CASCADE;
ALTER TABLE "term" ADD CONSTRAINT "term_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id");
ALTER TABLE "term_enrollment" ADD CONSTRAINT "term_enrollment_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "term"("id");
ALTER TABLE "term_enrollment" ADD CONSTRAINT "term_enrollment_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id");
ALTER TABLE "testcase" ADD CONSTRAINT "testcase_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenge"("id") ON DELETE CASCADE;
ALTER TABLE "testcase_assertion" ADD CONSTRAINT "testcase_assertion_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "field"("id") ON DELETE CASCADE;
ALTER TABLE "testcase_assertion" ADD CONSTRAINT "testcase_assertion_invocation_id_fkey" FOREIGN KEY ("invocation_id") REFERENCES "testcase_invocation"("id") ON DELETE CASCADE;
ALTER TABLE "testcase_assertion" ADD CONSTRAINT "testcase_assertion_testcase_id_fkey" FOREIGN KEY ("testcase_id") REFERENCES "testcase"("id") ON DELETE CASCADE;
ALTER TABLE "testcase_invocation" ADD CONSTRAINT "testcase_invocation_constructor_id_fkey" FOREIGN KEY ("constructor_id") REFERENCES "constructor"("id") ON DELETE CASCADE;
ALTER TABLE "testcase_invocation" ADD CONSTRAINT "testcase_invocation_dispatch_class_id_fkey" FOREIGN KEY ("dispatch_class_id") REFERENCES "class_entity"("id") ON DELETE CASCADE;
ALTER TABLE "testcase_invocation" ADD CONSTRAINT "testcase_invocation_method_id_fkey" FOREIGN KEY ("method_id") REFERENCES "method"("id") ON DELETE CASCADE;
ALTER TABLE "testcase_invocation" ADD CONSTRAINT "testcase_invocation_receiver_constructor_id_fkey" FOREIGN KEY ("receiver_constructor_id") REFERENCES "constructor"("id") ON DELETE CASCADE;
ALTER TABLE "testcase_invocation" ADD CONSTRAINT "testcase_invocation_testcase_id_fkey" FOREIGN KEY ("testcase_id") REFERENCES "testcase"("id") ON DELETE CASCADE;
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE CASCADE;
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "weekly_ranking_entry" ADD CONSTRAINT "weekly_ranking_entry_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_account"("id") ON DELETE CASCADE;
ALTER TABLE "weekly_ranking_entry" ADD CONSTRAINT "weekly_ranking_entry_week_end_fkey" FOREIGN KEY ("week_end") REFERENCES "weekly_ranking_week"("week_end") ON DELETE CASCADE;
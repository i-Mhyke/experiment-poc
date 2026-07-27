CREATE EXTENSION IF NOT EXISTS vector;--> statement-breakpoint
CREATE TYPE "public"."failure_category" AS ENUM('invalid_input', 'source_unavailable', 'source_too_large', 'unsupported_content', 'invalid_output', 'evidence_mismatch', 'embedding_failed', 'database_failed', 'agency_scope_violation', 'insufficient_evidence', 'workflow_interrupted', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."ingestion_run_status" AS ENUM('running', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."source_kind" AS ENUM('html_upload', 'url');--> statement-breakpoint
CREATE TYPE "public"."source_status" AS ENUM('received', 'cleaning', 'extracting', 'normalizing', 'embedding', 'needs_embedding', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."concept_relation" AS ENUM('addresses', 'uses', 'affects', 'targets', 'belongs_to', 'tagged_with');--> statement-breakpoint
CREATE TYPE "public"."concept_type" AS ENUM('problem', 'intervention', 'metric', 'funnel_stage', 'channel', 'industry', 'variable', 'tag');--> statement-breakpoint
CREATE TYPE "public"."confidence_label" AS ENUM('high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."evidence_type" AS ENUM('reported', 'derived', 'inferred');--> statement-breakpoint
CREATE TYPE "public"."experiment_status" AS ENUM('ready', 'needs_review', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."learning_relation" AS ENUM('reports', 'generates');--> statement-breakpoint
CREATE TYPE "public"."metric_direction" AS ENUM('increase', 'decrease', 'neutral', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."record_type" AS ENUM('experiment', 'intervention', 'observation', 'strategy');--> statement-breakpoint
CREATE TABLE "agencies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "agencies_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "clients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"canonical_name" text NOT NULL,
	"display_name" text NOT NULL,
	"industry" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "clients_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "clients_agency_id_canonical_name_unique" UNIQUE("agency_id","canonical_name")
);
--> statement-breakpoint
CREATE TABLE "ingestion_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	"flue_run_id" text NOT NULL,
	"status" "ingestion_run_status" DEFAULT 'running' NOT NULL,
	"current_stage" text,
	"model" text,
	"prompt_version" text,
	"schema_version" text,
	"embedding_version" text,
	"input_count" integer,
	"output_count" integer,
	"error_category" "failure_category",
	"error_detail" text,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "ingestion_runs_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "ingestion_runs_input_count_non_negative" CHECK ("ingestion_runs"."input_count" IS NULL OR "ingestion_runs"."input_count" >= 0),
	CONSTRAINT "ingestion_runs_output_count_non_negative" CHECK ("ingestion_runs"."output_count" IS NULL OR "ingestion_runs"."output_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "source_passages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	"ordinal" integer NOT NULL,
	"heading_path" text,
	"location_label" text,
	"passage_text" text NOT NULL,
	"content_hash" text NOT NULL,
	"search_vector" "tsvector",
	"embedding" vector(1536),
	"embedding_model" text,
	"embedding_dimensions" integer,
	"embedding_version" text,
	"embedded_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "source_passages_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "source_passages_agency_id_source_id_ordinal_unique" UNIQUE("agency_id","source_id","ordinal"),
	CONSTRAINT "source_passages_ordinal_non_negative" CHECK ("source_passages"."ordinal" >= 0)
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"kind" "source_kind" NOT NULL,
	"source_type" text NOT NULL,
	"title" text,
	"original_url" text,
	"original_filename" text,
	"raw_html" text DEFAULT '' NOT NULL,
	"cleaned_text" text,
	"content_hash" text NOT NULL,
	"retrieved_at" timestamp with time zone,
	"http_status" integer,
	"content_type" text,
	"status" "source_status" DEFAULT 'received' NOT NULL,
	"error_category" "failure_category",
	"error_detail" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "sources_agency_id_id_unique" UNIQUE("agency_id","id")
);
--> statement-breakpoint
CREATE TABLE "concepts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"concept_type" "concept_type" NOT NULL,
	"canonical_name" text NOT NULL,
	"display_name" text NOT NULL,
	"aliases" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "concepts_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "concepts_agency_id_type_canonical_name_unique" UNIQUE("agency_id","concept_type","canonical_name")
);
--> statement-breakpoint
CREATE TABLE "experiment_concepts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"experiment_id" uuid NOT NULL,
	"concept_id" uuid NOT NULL,
	"relation" "concept_relation" NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "experiment_concepts_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "experiment_concepts_agency_id_experiment_concept_relation_unique" UNIQUE("agency_id","experiment_id","concept_id","relation")
);
--> statement-breakpoint
CREATE TABLE "experiment_evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"experiment_id" uuid NOT NULL,
	"passage_id" uuid NOT NULL,
	"claim_field" text NOT NULL,
	"excerpt" text NOT NULL,
	"evidence_type" "evidence_type" NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "experiment_evidence_agency_id_id_unique" UNIQUE("agency_id","id")
);
--> statement-breakpoint
CREATE TABLE "experiment_learnings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"experiment_id" uuid NOT NULL,
	"learning_id" uuid NOT NULL,
	"relation" "learning_relation" NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "experiment_learnings_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "experiment_learnings_agency_id_experiment_learning_relation_unique" UNIQUE("agency_id","experiment_id","learning_id","relation")
);
--> statement-breakpoint
CREATE TABLE "experiment_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"experiment_id" uuid NOT NULL,
	"metric_concept_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"direction" "metric_direction" NOT NULL,
	"baseline_value" text,
	"baseline_text" text,
	"result_value" text,
	"result_text" text,
	"unit" text,
	"reported_change" text,
	"evidence_type" "evidence_type" NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "experiment_metrics_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "experiment_metrics_agency_id_experiment_metric_role_unique" UNIQUE("agency_id","experiment_id","metric_concept_id","is_primary")
);
--> statement-breakpoint
CREATE TABLE "experiments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"record_type" "record_type" NOT NULL,
	"problem" text,
	"hypothesis" text,
	"intervention" text,
	"variables_changed" text,
	"baseline_context" text,
	"duration" text,
	"sample_size" text,
	"reported_result" text,
	"evidence_type" "evidence_type" NOT NULL,
	"completeness_flags" jsonb NOT NULL,
	"completeness_score" integer NOT NULL,
	"confidence_label" "confidence_label" NOT NULL,
	"confidence_reasons" jsonb NOT NULL,
	"status" "experiment_status" DEFAULT 'needs_review' NOT NULL,
	"search_document" text,
	"search_vector" "tsvector",
	"embedding" vector(1536),
	"extraction_model" text,
	"prompt_version" text,
	"schema_version" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "experiments_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "experiments_completeness_score_range" CHECK ("experiments"."completeness_score" >= 0 AND "experiments"."completeness_score" <= 7)
);
--> statement-breakpoint
CREATE TABLE "learnings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"text" text NOT NULL,
	"evidence_type" "evidence_type" NOT NULL,
	"confidence_label" "confidence_label" NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learnings_agency_id_id_unique" UNIQUE("agency_id","id")
);
--> statement-breakpoint
CREATE TABLE "memory_queries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"flue_run_id" text NOT NULL,
	"question" text NOT NULL,
	"detected_concepts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"retrieval_config_version" text NOT NULL,
	"answer" text,
	"overall_pattern" text,
	"evidence_strength" "confidence_label",
	"evidence_gaps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "memory_queries_agency_id_id_unique" UNIQUE("agency_id","id")
);
--> statement-breakpoint
CREATE TABLE "query_candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"query_id" uuid NOT NULL,
	"experiment_id" uuid NOT NULL,
	"semantic_score" double precision NOT NULL,
	"full_text_score" double precision NOT NULL,
	"taxonomy_graph_score" double precision NOT NULL,
	"final_score" double precision NOT NULL,
	"rank" integer NOT NULL,
	"retrieval_reason" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "query_candidates_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "query_candidates_agency_id_query_id_experiment_id_unique" UNIQUE("agency_id","query_id","experiment_id"),
	CONSTRAINT "query_candidates_rank_positive" CHECK ("query_candidates"."rank" >= 1)
);
--> statement-breakpoint
CREATE TABLE "query_citations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"query_id" uuid NOT NULL,
	"experiment_id" uuid NOT NULL,
	"passage_id" uuid NOT NULL,
	"answer_finding_index" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "query_citations_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "query_citations_answer_finding_index_non_negative" CHECK ("query_citations"."answer_finding_index" >= 0)
);
--> statement-breakpoint
ALTER TABLE "clients" ADD CONSTRAINT "clients_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingestion_runs" ADD CONSTRAINT "ingestion_runs_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingestion_runs" ADD CONSTRAINT "ingestion_runs_agency_id_source_id_sources_agency_id_id_fk" FOREIGN KEY ("agency_id","source_id") REFERENCES "public"."sources"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_passages" ADD CONSTRAINT "source_passages_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_passages" ADD CONSTRAINT "source_passages_agency_id_source_id_sources_agency_id_id_fk" FOREIGN KEY ("agency_id","source_id") REFERENCES "public"."sources"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_agency_id_client_id_clients_agency_id_id_fk" FOREIGN KEY ("agency_id","client_id") REFERENCES "public"."clients"("agency_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "concepts" ADD CONSTRAINT "concepts_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_concepts" ADD CONSTRAINT "experiment_concepts_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_concepts" ADD CONSTRAINT "experiment_concepts_agency_id_experiment_id_experiments_agency_id_id_fk" FOREIGN KEY ("agency_id","experiment_id") REFERENCES "public"."experiments"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_concepts" ADD CONSTRAINT "experiment_concepts_agency_id_concept_id_concepts_agency_id_id_fk" FOREIGN KEY ("agency_id","concept_id") REFERENCES "public"."concepts"("agency_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_evidence" ADD CONSTRAINT "experiment_evidence_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_evidence" ADD CONSTRAINT "experiment_evidence_agency_id_experiment_id_experiments_agency_id_id_fk" FOREIGN KEY ("agency_id","experiment_id") REFERENCES "public"."experiments"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_evidence" ADD CONSTRAINT "experiment_evidence_agency_id_passage_id_source_passages_agency_id_id_fk" FOREIGN KEY ("agency_id","passage_id") REFERENCES "public"."source_passages"("agency_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_learnings" ADD CONSTRAINT "experiment_learnings_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_learnings" ADD CONSTRAINT "experiment_learnings_agency_id_experiment_id_experiments_agency_id_id_fk" FOREIGN KEY ("agency_id","experiment_id") REFERENCES "public"."experiments"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_learnings" ADD CONSTRAINT "experiment_learnings_agency_id_learning_id_learnings_agency_id_id_fk" FOREIGN KEY ("agency_id","learning_id") REFERENCES "public"."learnings"("agency_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_metrics" ADD CONSTRAINT "experiment_metrics_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_metrics" ADD CONSTRAINT "experiment_metrics_agency_id_experiment_id_experiments_agency_id_id_fk" FOREIGN KEY ("agency_id","experiment_id") REFERENCES "public"."experiments"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_metrics" ADD CONSTRAINT "experiment_metrics_agency_id_metric_concept_id_concepts_agency_id_id_fk" FOREIGN KEY ("agency_id","metric_concept_id") REFERENCES "public"."concepts"("agency_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_agency_id_source_id_sources_agency_id_id_fk" FOREIGN KEY ("agency_id","source_id") REFERENCES "public"."sources"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_agency_id_client_id_clients_agency_id_id_fk" FOREIGN KEY ("agency_id","client_id") REFERENCES "public"."clients"("agency_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnings" ADD CONSTRAINT "learnings_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memory_queries" ADD CONSTRAINT "memory_queries_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_candidates" ADD CONSTRAINT "query_candidates_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_candidates" ADD CONSTRAINT "query_candidates_agency_id_query_id_memory_queries_agency_id_id_fk" FOREIGN KEY ("agency_id","query_id") REFERENCES "public"."memory_queries"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_candidates" ADD CONSTRAINT "query_candidates_agency_id_experiment_id_experiments_agency_id_id_fk" FOREIGN KEY ("agency_id","experiment_id") REFERENCES "public"."experiments"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_citations" ADD CONSTRAINT "query_citations_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_citations" ADD CONSTRAINT "query_citations_agency_id_query_id_memory_queries_agency_id_id_fk" FOREIGN KEY ("agency_id","query_id") REFERENCES "public"."memory_queries"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_citations" ADD CONSTRAINT "query_citations_agency_id_experiment_id_experiments_agency_id_id_fk" FOREIGN KEY ("agency_id","experiment_id") REFERENCES "public"."experiments"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_citations" ADD CONSTRAINT "query_citations_agency_id_passage_id_source_passages_agency_id_id_fk" FOREIGN KEY ("agency_id","passage_id") REFERENCES "public"."source_passages"("agency_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "clients_agency_id_idx" ON "clients" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "ingestion_runs_agency_id_idx" ON "ingestion_runs" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "ingestion_runs_agency_id_source_id_idx" ON "ingestion_runs" USING btree ("agency_id","source_id");--> statement-breakpoint
CREATE INDEX "source_passages_agency_id_idx" ON "source_passages" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "source_passages_agency_id_source_id_idx" ON "source_passages" USING btree ("agency_id","source_id");--> statement-breakpoint
CREATE INDEX "sources_agency_id_idx" ON "sources" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "sources_agency_id_client_id_idx" ON "sources" USING btree ("agency_id","client_id");--> statement-breakpoint
CREATE INDEX "sources_agency_id_status_updated_at_idx" ON "sources" USING btree ("agency_id","status","updated_at");--> statement-breakpoint
CREATE INDEX "concepts_agency_id_idx" ON "concepts" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "experiment_concepts_agency_id_idx" ON "experiment_concepts" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "experiment_concepts_agency_id_experiment_id_idx" ON "experiment_concepts" USING btree ("agency_id","experiment_id");--> statement-breakpoint
CREATE INDEX "experiment_concepts_agency_id_concept_id_idx" ON "experiment_concepts" USING btree ("agency_id","concept_id");--> statement-breakpoint
CREATE INDEX "experiment_evidence_agency_id_idx" ON "experiment_evidence" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "experiment_evidence_agency_id_experiment_id_idx" ON "experiment_evidence" USING btree ("agency_id","experiment_id");--> statement-breakpoint
CREATE INDEX "experiment_evidence_agency_id_passage_id_idx" ON "experiment_evidence" USING btree ("agency_id","passage_id");--> statement-breakpoint
CREATE INDEX "experiment_learnings_agency_id_idx" ON "experiment_learnings" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "experiment_learnings_agency_id_experiment_id_idx" ON "experiment_learnings" USING btree ("agency_id","experiment_id");--> statement-breakpoint
CREATE INDEX "experiment_learnings_agency_id_learning_id_idx" ON "experiment_learnings" USING btree ("agency_id","learning_id");--> statement-breakpoint
CREATE INDEX "experiment_metrics_agency_id_idx" ON "experiment_metrics" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "experiment_metrics_agency_id_experiment_id_idx" ON "experiment_metrics" USING btree ("agency_id","experiment_id");--> statement-breakpoint
CREATE INDEX "experiment_metrics_agency_id_metric_concept_id_idx" ON "experiment_metrics" USING btree ("agency_id","metric_concept_id");--> statement-breakpoint
CREATE INDEX "experiments_agency_id_idx" ON "experiments" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "experiments_agency_id_source_id_idx" ON "experiments" USING btree ("agency_id","source_id");--> statement-breakpoint
CREATE INDEX "experiments_agency_id_client_id_idx" ON "experiments" USING btree ("agency_id","client_id");--> statement-breakpoint
CREATE INDEX "experiments_agency_id_status_updated_at_idx" ON "experiments" USING btree ("agency_id","status","updated_at");--> statement-breakpoint
CREATE INDEX "learnings_agency_id_idx" ON "learnings" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "memory_queries_agency_id_idx" ON "memory_queries" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "memory_queries_agency_id_created_at_idx" ON "memory_queries" USING btree ("agency_id","created_at");--> statement-breakpoint
CREATE INDEX "query_candidates_agency_id_idx" ON "query_candidates" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "query_candidates_agency_id_query_id_idx" ON "query_candidates" USING btree ("agency_id","query_id");--> statement-breakpoint
CREATE INDEX "query_candidates_agency_id_experiment_id_idx" ON "query_candidates" USING btree ("agency_id","experiment_id");--> statement-breakpoint
CREATE INDEX "query_citations_agency_id_idx" ON "query_citations" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "query_citations_agency_id_query_id_idx" ON "query_citations" USING btree ("agency_id","query_id");
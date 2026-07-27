ALTER TABLE "clients" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "clients" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "clients_agency_isolation" ON "clients"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "sources" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sources" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "sources_agency_isolation" ON "sources"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "source_passages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "source_passages" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "source_passages_agency_isolation" ON "source_passages"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "ingestion_runs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ingestion_runs" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "ingestion_runs_agency_isolation" ON "ingestion_runs"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "experiments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "experiments" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "experiments_agency_isolation" ON "experiments"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "concepts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "concepts" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "concepts_agency_isolation" ON "concepts"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "experiment_concepts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "experiment_concepts" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "experiment_concepts_agency_isolation" ON "experiment_concepts"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "experiment_metrics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "experiment_metrics" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "experiment_metrics_agency_isolation" ON "experiment_metrics"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "learnings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "learnings" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "learnings_agency_isolation" ON "learnings"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "experiment_learnings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "experiment_learnings" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "experiment_learnings_agency_isolation" ON "experiment_learnings"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "experiment_evidence" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "experiment_evidence" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "experiment_evidence_agency_isolation" ON "experiment_evidence"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "memory_queries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "memory_queries" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "memory_queries_agency_isolation" ON "memory_queries"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "query_candidates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "query_candidates" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "query_candidates_agency_isolation" ON "query_candidates"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "query_citations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "query_citations" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "query_citations_agency_isolation" ON "query_citations"
  FOR ALL
  USING (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid)
  WITH CHECK (agency_id = nullif(current_setting('app.agency_id', true), '')::uuid);

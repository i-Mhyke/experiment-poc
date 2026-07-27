ALTER TABLE "source_passages"
  DROP COLUMN IF EXISTS "search_vector";--> statement-breakpoint
ALTER TABLE "source_passages"
  ADD COLUMN "search_vector" tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce("passage_text", ''))) STORED;--> statement-breakpoint
ALTER TABLE "experiments"
  DROP COLUMN IF EXISTS "search_vector";--> statement-breakpoint
ALTER TABLE "experiments"
  ADD COLUMN "search_vector" tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce("search_document", ''))) STORED;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "source_passages_search_vector_gin_idx"
  ON "source_passages" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "experiments_search_vector_gin_idx"
  ON "experiments" USING gin ("search_vector");

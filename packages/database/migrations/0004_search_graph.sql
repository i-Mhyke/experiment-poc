CREATE INDEX IF NOT EXISTS "experiments_embedding_hnsw_idx"
  ON "experiments" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "source_passages_embedding_hnsw_idx"
  ON "source_passages" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE OR REPLACE VIEW "memory_nodes" AS
  SELECT
    e.agency_id,
    'experiment'::text AS node_type,
    e.id::text AS node_id,
    coalesce(e.intervention, e.problem, e.id::text) AS label
  FROM experiments e
  UNION ALL
  SELECT
    c.agency_id,
    'concept'::text AS node_type,
    c.id::text AS node_id,
    c.display_name AS label
  FROM concepts c
  UNION ALL
  SELECT
    l.agency_id,
    'learning'::text AS node_type,
    l.id::text AS node_id,
    left(l.text, 120) AS label
  FROM learnings l
  UNION ALL
  SELECT
    sp.agency_id,
    'passage'::text AS node_type,
    sp.id::text AS node_id,
    coalesce(sp.location_label, sp.id::text) AS label
  FROM source_passages sp;--> statement-breakpoint
CREATE OR REPLACE VIEW "memory_edges" AS
  SELECT
    ec.agency_id,
    'experiment'::text AS source_node_type,
    ec.experiment_id::text AS source_node_id,
    ec.relation::text AS relation,
    'concept'::text AS target_node_type,
    ec.concept_id::text AS target_node_id,
    ec.experiment_id AS experiment_id,
    jsonb_build_object(
      'label', c.display_name,
      'conceptType', c.concept_type,
      'isPrimary', ec.is_primary
    ) AS metadata
  FROM experiment_concepts ec
  JOIN concepts c
    ON c.agency_id = ec.agency_id
   AND c.id = ec.concept_id
  UNION ALL
  SELECT
    em.agency_id,
    'experiment'::text AS source_node_type,
    em.experiment_id::text AS source_node_id,
    'measures'::text AS relation,
    'concept'::text AS target_node_type,
    em.metric_concept_id::text AS target_node_id,
    em.experiment_id AS experiment_id,
    jsonb_build_object(
      'label', c.display_name,
      'direction', em.direction,
      'isPrimary', em.is_primary
    ) AS metadata
  FROM experiment_metrics em
  JOIN concepts c
    ON c.agency_id = em.agency_id
   AND c.id = em.metric_concept_id
  UNION ALL
  SELECT
    el.agency_id,
    'experiment'::text AS source_node_type,
    el.experiment_id::text AS source_node_id,
    el.relation::text AS relation,
    'learning'::text AS target_node_type,
    el.learning_id::text AS target_node_id,
    el.experiment_id AS experiment_id,
    jsonb_build_object(
      'label', left(l.text, 120),
      'evidenceType', l.evidence_type
    ) AS metadata
  FROM experiment_learnings el
  JOIN learnings l
    ON l.agency_id = el.agency_id
   AND l.id = el.learning_id
  UNION ALL
  SELECT
    ee.agency_id,
    'experiment'::text AS source_node_type,
    ee.experiment_id::text AS source_node_id,
    'evidenced_by'::text AS relation,
    'passage'::text AS target_node_type,
    ee.passage_id::text AS target_node_id,
    ee.experiment_id AS experiment_id,
    jsonb_build_object(
      'label', ee.claim_field,
      'evidenceType', ee.evidence_type
    ) AS metadata
  FROM experiment_evidence ee;--> statement-breakpoint
GRANT SELECT ON "memory_nodes" TO experiment_memory_runtime;--> statement-breakpoint
GRANT SELECT ON "memory_edges" TO experiment_memory_runtime;

import { relations } from 'drizzle-orm'

import { agencies } from './agencies'
import {
  concepts,
  experimentConcepts,
  experimentEvidence,
  experimentLearnings,
  experimentMetrics,
  experiments,
  learnings,
} from './experiments'
import { clients, ingestionRuns, sourcePassages, sources } from './sources'
import { memoryQueries, queryCandidates, queryCitations } from './queries'

export const agenciesRelations = relations(agencies, ({ many }) => ({
  clients: many(clients),
  sources: many(sources),
  experiments: many(experiments),
}))

export const clientsRelations = relations(clients, ({ one, many }) => ({
  agency: one(agencies, {
    fields: [clients.agencyId],
    references: [agencies.id],
  }),
  sources: many(sources),
  experiments: many(experiments),
}))

export const sourcesRelations = relations(sources, ({ one, many }) => ({
  agency: one(agencies, {
    fields: [sources.agencyId],
    references: [agencies.id],
  }),
  client: one(clients, {
    fields: [sources.agencyId, sources.clientId],
    references: [clients.agencyId, clients.id],
  }),
  passages: many(sourcePassages),
  ingestionRuns: many(ingestionRuns),
  experiments: many(experiments),
}))

export const sourcePassagesRelations = relations(sourcePassages, ({ one, many }) => ({
  agency: one(agencies, {
    fields: [sourcePassages.agencyId],
    references: [agencies.id],
  }),
  source: one(sources, {
    fields: [sourcePassages.agencyId, sourcePassages.sourceId],
    references: [sources.agencyId, sources.id],
  }),
  evidence: many(experimentEvidence),
}))

export const experimentsRelations = relations(experiments, ({ one, many }) => ({
  agency: one(agencies, {
    fields: [experiments.agencyId],
    references: [agencies.id],
  }),
  source: one(sources, {
    fields: [experiments.agencyId, experiments.sourceId],
    references: [sources.agencyId, sources.id],
  }),
  client: one(clients, {
    fields: [experiments.agencyId, experiments.clientId],
    references: [clients.agencyId, clients.id],
  }),
  concepts: many(experimentConcepts),
  metrics: many(experimentMetrics),
  learnings: many(experimentLearnings),
  evidence: many(experimentEvidence),
  queryCandidates: many(queryCandidates),
  queryCitations: many(queryCitations),
}))

export const conceptsRelations = relations(concepts, ({ one, many }) => ({
  agency: one(agencies, {
    fields: [concepts.agencyId],
    references: [agencies.id],
  }),
  experimentLinks: many(experimentConcepts),
  metricLinks: many(experimentMetrics),
}))

export const experimentConceptsRelations = relations(experimentConcepts, ({ one }) => ({
  experiment: one(experiments, {
    fields: [experimentConcepts.agencyId, experimentConcepts.experimentId],
    references: [experiments.agencyId, experiments.id],
  }),
  concept: one(concepts, {
    fields: [experimentConcepts.agencyId, experimentConcepts.conceptId],
    references: [concepts.agencyId, concepts.id],
  }),
}))

export const experimentMetricsRelations = relations(experimentMetrics, ({ one }) => ({
  experiment: one(experiments, {
    fields: [experimentMetrics.agencyId, experimentMetrics.experimentId],
    references: [experiments.agencyId, experiments.id],
  }),
  metricConcept: one(concepts, {
    fields: [experimentMetrics.agencyId, experimentMetrics.metricConceptId],
    references: [concepts.agencyId, concepts.id],
  }),
}))

export const learningsRelations = relations(learnings, ({ one, many }) => ({
  agency: one(agencies, {
    fields: [learnings.agencyId],
    references: [agencies.id],
  }),
  experimentLinks: many(experimentLearnings),
}))

export const experimentLearningsRelations = relations(experimentLearnings, ({ one }) => ({
  experiment: one(experiments, {
    fields: [experimentLearnings.agencyId, experimentLearnings.experimentId],
    references: [experiments.agencyId, experiments.id],
  }),
  learning: one(learnings, {
    fields: [experimentLearnings.agencyId, experimentLearnings.learningId],
    references: [learnings.agencyId, learnings.id],
  }),
}))

export const experimentEvidenceRelations = relations(experimentEvidence, ({ one }) => ({
  experiment: one(experiments, {
    fields: [experimentEvidence.agencyId, experimentEvidence.experimentId],
    references: [experiments.agencyId, experiments.id],
  }),
  passage: one(sourcePassages, {
    fields: [experimentEvidence.agencyId, experimentEvidence.passageId],
    references: [sourcePassages.agencyId, sourcePassages.id],
  }),
}))

export const memoryQueriesRelations = relations(memoryQueries, ({ one, many }) => ({
  agency: one(agencies, {
    fields: [memoryQueries.agencyId],
    references: [agencies.id],
  }),
  candidates: many(queryCandidates),
  citations: many(queryCitations),
}))

export const queryCandidatesRelations = relations(queryCandidates, ({ one }) => ({
  query: one(memoryQueries, {
    fields: [queryCandidates.agencyId, queryCandidates.queryId],
    references: [memoryQueries.agencyId, memoryQueries.id],
  }),
  experiment: one(experiments, {
    fields: [queryCandidates.agencyId, queryCandidates.experimentId],
    references: [experiments.agencyId, experiments.id],
  }),
}))

export const queryCitationsRelations = relations(queryCitations, ({ one }) => ({
  query: one(memoryQueries, {
    fields: [queryCitations.agencyId, queryCitations.queryId],
    references: [memoryQueries.agencyId, memoryQueries.id],
  }),
  experiment: one(experiments, {
    fields: [queryCitations.agencyId, queryCitations.experimentId],
    references: [experiments.agencyId, experiments.id],
  }),
  passage: one(sourcePassages, {
    fields: [queryCitations.agencyId, queryCitations.passageId],
    references: [sourcePassages.agencyId, sourcePassages.id],
  }),
}))

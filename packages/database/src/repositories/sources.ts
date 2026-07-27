import { createHash } from 'node:crypto'

import { and, eq } from 'drizzle-orm'

import type {
  AgencyId,
  CreateSourceInput,
  SourceId,
  SourceStatus,
  SourceSummary,
} from '@experiment-memory/contracts'

import type { AgencyTx } from '../tenancy/with-agency-transaction'
import { clients, sourcePassages, sources } from '../schema'

export type CreateSourceParams = {
  clientName: string
  title?: string | undefined
  sourceType?: string | undefined
  source: CreateSourceInput
}

function nowIso(): string {
  return new Date().toISOString()
}

function canonicalName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

function hashContent(content: string): string {
  return createHash('sha256').update(content).digest('hex')
}

async function upsertClient(
  tx: AgencyTx,
  agencyId: string,
  clientName: string,
): Promise<string> {
  const canonical = canonicalName(clientName)
  const timestamp = nowIso()
  const existing = await tx
    .select({ id: clients.id })
    .from(clients)
    .where(and(eq(clients.agencyId, agencyId), eq(clients.canonicalName, canonical)))

  if (existing[0]) {
    return existing[0].id
  }

  const [created] = await tx
    .insert(clients)
    .values({
      agencyId,
      canonicalName: canonical,
      displayName: clientName.trim(),
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .returning({ id: clients.id })

  if (!created) {
    throw new Error('Failed to create client')
  }

  return created.id
}

export async function createSource(
  tx: AgencyTx,
  agencyId: string,
  input: CreateSourceParams,
): Promise<{ sourceId: SourceId; status: 'received' }> {
  const timestamp = nowIso()
  const clientId = await upsertClient(tx, agencyId, input.clientName)

  let rawHtml = ''
  let originalUrl: string | null = null
  let originalFilename: string | null = null

  if (input.source.kind === 'html_upload') {
    rawHtml = input.source.html
    originalFilename = `${input.title ?? 'upload'}.html`
  } else {
    originalUrl = input.source.url
  }

  const [row] = await tx
    .insert(sources)
    .values({
      agencyId,
      clientId,
      kind: input.source.kind,
      sourceType: input.sourceType ?? 'case_study',
      title: input.title ?? null,
      originalUrl,
      originalFilename,
      rawHtml,
      contentHash: hashContent(rawHtml || originalUrl || ''),
      status: 'received',
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    .returning({ id: sources.id })

  if (!row) {
    throw new Error('Failed to create source')
  }

  return { sourceId: row.id as SourceId, status: 'received' }
}

export async function getSource(
  tx: AgencyTx,
  sourceId: SourceId,
): Promise<SourceSummary | null> {
  const [row] = await tx.select().from(sources).where(eq(sources.id, sourceId))
  if (!row) {
    return null
  }

  return {
    id: row.id as SourceId,
    agencyId: row.agencyId as AgencyId,
    kind: row.kind,
    title: row.title,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export async function updateSourceStatus(
  tx: AgencyTx,
  sourceId: SourceId,
  status: SourceStatus,
  error?: { category: NonNullable<typeof sources.$inferSelect.errorCategory>; detail?: string },
): Promise<void> {
  await tx
    .update(sources)
    .set({
      status,
      errorCategory: error?.category ?? null,
      errorDetail: error?.detail ?? null,
      updatedAt: nowIso(),
    })
    .where(eq(sources.id, sourceId))
}

export type PassageInput = {
  ordinal: number
  headingPath?: string | null
  locationLabel?: string | null
  passageText: string
  contentHash: string
  embedding?: number[] | null
  embeddingModel?: string | null
  embeddingDimensions?: number | null
  embeddingVersion?: string | null
  embeddedAt?: string | null
}

export async function replaceSourcePassages(
  tx: AgencyTx,
  agencyId: string,
  sourceId: SourceId,
  passages: PassageInput[],
): Promise<void> {
  await tx
    .delete(sourcePassages)
    .where(and(eq(sourcePassages.agencyId, agencyId), eq(sourcePassages.sourceId, sourceId)))

  if (passages.length === 0) {
    return
  }

  const timestamp = nowIso()
  await tx.insert(sourcePassages).values(
    passages.map((passage) => ({
      agencyId,
      sourceId,
      ordinal: passage.ordinal,
      headingPath: passage.headingPath ?? null,
      locationLabel: passage.locationLabel ?? null,
      passageText: passage.passageText,
      contentHash: passage.contentHash,
      embedding: passage.embedding ?? null,
      embeddingModel: passage.embeddingModel ?? null,
      embeddingDimensions: passage.embeddingDimensions ?? null,
      embeddingVersion: passage.embeddingVersion ?? null,
      embeddedAt: passage.embeddedAt ?? null,
      createdAt: timestamp,
    })),
  )
}

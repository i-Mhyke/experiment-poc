import * as v from 'valibot'

import { AgencyIdSchema, CreateSourceRequestSchema } from '@experiment-memory/contracts'
import { createSource, withAgencyTransaction } from '@experiment-memory/database'

import { getDatabase } from './db'

export type CreateSourceInput =
  | { agencyId: string; kind: 'html_upload'; fileName: string; html: string }
  | { agencyId: string; kind: 'url'; url: string }

export type CreateSourceResult = { sourceId: string }

export async function persistSource(input: CreateSourceInput): Promise<CreateSourceResult> {
  const agencyId = v.parse(AgencyIdSchema, input.agencyId)
  const db = getDatabase()

  const request =
    input.kind === 'html_upload'
      ? {
          agencyId,
          clientName: 'Imported client',
          title: input.fileName.replace(/\.html$/i, ''),
          source: { kind: 'html_upload' as const, html: input.html },
        }
      : {
          agencyId,
          clientName: 'Imported client',
          title: new URL(input.url).hostname,
          source: { kind: 'url' as const, url: input.url },
        }

  const parsed = v.parse(CreateSourceRequestSchema, request)

  return withAgencyTransaction(db, agencyId, async (tx) => {
    const result = await createSource(tx, agencyId, {
      clientName: parsed.clientName,
      title: parsed.title,
      source: parsed.source,
    })
    return { sourceId: result.sourceId }
  })
}

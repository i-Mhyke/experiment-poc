import type { AgencyId } from '@experiment-memory/contracts'
import {
  CreateSourceRequestSchema,
  type CreateSourceRequest,
} from '@experiment-memory/contracts'
import * as v from 'valibot'

import { normalizeWhitespace } from '../shared'

export class SourceInputError extends Error {
  readonly code: 'invalid_input' | 'agency_scope_violation'

  constructor(code: 'invalid_input' | 'agency_scope_violation', message: string) {
    super(message)
    this.name = 'SourceInputError'
    this.code = code
  }
}

export function normalizeCreateSourceRequest(input: unknown): CreateSourceRequest {
  if (typeof input !== 'object' || input === null) {
    throw new SourceInputError('invalid_input', 'Request must be an object')
  }

  const raw = input as Record<string, unknown>
  const source =
    typeof raw.source === 'object' && raw.source !== null
      ? (raw.source as Record<string, unknown>)
      : null

  if (source && 'html' in source && 'url' in source) {
    throw new SourceInputError(
      'invalid_input',
      'Source input must include either HTML or URL, not both',
    )
  }

  const normalized = {
    ...raw,
    clientName:
      typeof raw.clientName === 'string'
        ? normalizeWhitespace(raw.clientName)
        : raw.clientName,
    title:
      typeof raw.title === 'string' ? normalizeWhitespace(raw.title) : raw.title,
    source: raw.source,
  }

  try {
    return v.parse(CreateSourceRequestSchema, normalized)
  } catch (error) {
    const message =
      error instanceof v.ValiError
        ? error.issues.map((issue) => issue.message).join('; ')
        : 'Invalid source request'
    throw new SourceInputError('invalid_input', message)
  }
}

export function assertAgencyScope(
  callerAgencyId: AgencyId,
  requestAgencyId: AgencyId,
): void {
  if (callerAgencyId !== requestAgencyId) {
    throw new SourceInputError(
      'agency_scope_violation',
      'Caller agency does not match request agency',
    )
  }
}

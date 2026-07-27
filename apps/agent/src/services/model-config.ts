export const EXTRACTION_MODEL = 'openai/gpt-5.4-mini'
export const NORMALIZATION_MODEL = 'openai/gpt-5.4-mini'
export const SYNTHESIS_MODEL = 'openai/gpt-5.4-mini'

export const EMBEDDING_MODEL = 'text-embedding-3-small'
export const EMBEDDING_DIMENSIONS = 1536
export const EMBEDDING_VERSION = 'v1'

export const EXTRACTION_PROMPT_VERSION = 'v1'
export const NORMALIZATION_PROMPT_VERSION = 'v1'
export const SYNTHESIS_PROMPT_VERSION = 'v1'
export const SCHEMA_VERSION = 'v1'
export const RETRIEVAL_CONFIG_VERSION = 'v1'

export const MAX_EMBEDDING_BATCH_SIZE = 64
export const MAX_EXTRACTION_PASSAGES = 6
export const MAX_EXTRACTION_CHARS = 14_000

export const STAGE_LABELS = {
  loading: 'Loading source',
  fetching: 'Fetching URL',
  cleaning: 'Cleaning content',
  segmenting: 'Segmenting passages',
  extracting: 'Extracting experiments',
  normalizing: 'Normalizing records',
  validating: 'Validating evidence',
  persisting: 'Saving records',
  embedding: 'Generating embeddings',
} as const

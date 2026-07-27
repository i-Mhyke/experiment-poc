/* eslint-disable */
interface Env {
  DATABASE_URL: string
  OPENAI_API_KEY: string
  FLUE_INTERNAL_TOKEN: string
  EXTRACTION_MODEL?: string
  SYNTHESIS_MODEL?: string
  EMBEDDING_MODEL?: string
}

declare module 'cloudflare:workers' {
  interface Env extends Cloudflare.Env {}
}

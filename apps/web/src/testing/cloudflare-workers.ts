export const env = {
  DATABASE_URL: 'postgresql://user:pass@localhost/db',
  FLUE_INTERNAL_TOKEN: 'a'.repeat(32),
  AGENT_BASE_URL: 'http://127.0.0.1:8788',
} satisfies Record<string, string>

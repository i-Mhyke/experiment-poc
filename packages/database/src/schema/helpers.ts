import { customType } from 'drizzle-orm/pg-core'

export const tsvector = customType<{ data: string }>({
  dataType() {
    return 'tsvector'
  },
})

export const tenantUnique = (tableName: string) => `${tableName}_agency_id_id_unique`

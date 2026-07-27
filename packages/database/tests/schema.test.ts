import { getTableColumns, getTableName, isTable } from 'drizzle-orm'
import { getTableConfig } from 'drizzle-orm/pg-core'
import { describe, expect, it } from 'vitest'

import { agencies, tenantTables } from '../src/schema'

describe('agency-scoped schema', () => {
  it('defines agencies as the root table without agencyId', () => {
    const columns = getTableColumns(agencies)
    expect('agencyId' in columns).toBe(false)
    expect(columns.id).toBeDefined()
  })

  it('requires agencyId and composite unique (agencyId, id) on every tenant table', () => {
    for (const table of tenantTables) {
      expect(isTable(table)).toBe(true)
      const name = getTableName(table)
      const columns = getTableColumns(table)
      const agencyColumn = columns.agencyId

      expect(agencyColumn, `${name} missing agencyId`).toBeDefined()
      expect(agencyColumn?.notNull, `${name} agencyId must be NOT NULL`).toBe(true)

      const config = getTableConfig(table)
      const compositeUnique = config.uniqueConstraints.find((constraint) => {
        const columnNames = constraint.columns.map((column) => column.name)
        return columnNames.includes('agency_id') && columnNames.includes('id')
      })

      expect(compositeUnique, `${name} missing UNIQUE(agency_id, id)`).toBeDefined()
    }
  })

  it('exports all tenant tables from the schema index', () => {
    expect(tenantTables.length).toBeGreaterThanOrEqual(14)
  })
})

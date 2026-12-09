import { describe, expect, it } from 'vitest'
import { PgDialect } from 'drizzle-orm/pg-core'
import { buildWhereConditions, tokenizeSearchTerms } from '../controllers/postings.controller.js'

const dialect = new PgDialect()

function compileWhere(filters: Parameters<typeof buildWhereConditions>[0]) {
  const where = buildWhereConditions(filters)
  if (!where) {
    throw new Error('Expected WHERE clause to be defined')
  }
  return dialect.sqlToQuery(where)
}

describe('tokenizeSearchTerms', () => {
  it('splits whitespace and comma-separated terms and deduplicates case-insensitively', () => {
    expect(tokenizeSearchTerms('  React, TypeScript  react  backend ')).toEqual([
      'React',
      'TypeScript',
      'backend',
    ])
  })

  it('returns an empty array for blank input', () => {
    expect(tokenizeSearchTerms('   ,  ')).toEqual([])
  })
})

describe('buildWhereConditions', () => {
  it('searches title, description, companyName, location, seniorityLevel, and stack for q', () => {
    const query = compileWhere({ q: 'React' })

    expect(query.sql).toContain('"postings"."title" ilike')
    expect(query.sql).toContain('"postings"."description" ilike')
    expect(query.sql).toContain('"recruiters"."company_name" ilike')
    expect(query.sql).toContain('"postings"."location" ilike')
    expect(query.sql).toContain('"postings"."seniority_level" ilike')
    expect(query.sql).toContain('unnest(COALESCE("postings"."stack", ARRAY[]::text[])) AS tag')
    expect(query.sql).toContain('tag ILIKE')
    expect(query.params).toContain('%React%')
  })

  it('requires every term in multi-keyword search to match at least one field', () => {
    const query = compileWhere({ q: 'Frontend, TypeScript' })

    expect(query.params.filter((p) => p === '%Frontend%')).toHaveLength(6)
    expect(query.params.filter((p) => p === '%TypeScript%')).toHaveLength(6)
  })

  it('escapes LIKE wildcards in search terms', () => {
    const query = compileWhere({ q: 'C_Sharp 100%' })

    expect(query.params).toContain('%C\\_Sharp%')
    expect(query.params).toContain('%100\\%%')
  })

  it('filters stack tags case-insensitively via unnest + ILIKE', () => {
    const query = compileWhere({ stack: ['react', 'Node.js'] })

    expect(query.sql).toContain('unnest(COALESCE("postings"."stack", ARRAY[]::text[])) AS tag')
    expect(query.sql).toContain('tag ILIKE')
    expect(query.params).toContain('react')
    expect(query.params).toContain('Node.js')
  })
})

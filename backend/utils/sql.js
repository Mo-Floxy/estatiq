/**
 * Small SQL builders for dynamic SET/INSERT clauses.
 *
 * Column names come only from hard-coded allow-lists in the models.
 * Every value is emitted as a `?` placeholder and bound by mysql2.
 */

const SAFE_IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/

function column(key) {
  if (!SAFE_IDENTIFIER.test(key)) throw new Error(`Unsafe column name: ${key}`)
  return `\`${key}\``
}

export function buildInsert(data, allowed) {
  const keys = allowed.filter((key) => data[key] !== undefined)
  if (!keys.length) throw new Error('No insertable fields supplied.')

  return {
    columns: keys.map(column).join(', '),
    placeholders: keys.map(() => '?').join(', '),
    values: keys.map((key) => data[key]),
  }
}

export function buildUpdate(data, allowed) {
  const keys = allowed.filter((key) => data[key] !== undefined)
  if (!keys.length) return null

  return {
    sql: `SET ${keys.map((key) => `${column(key)} = ?`).join(', ')}`,
    values: keys.map((key) => data[key]),
  }
}

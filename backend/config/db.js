import mysql from 'mysql2/promise'
import { env } from './env.js'

/**
 * Single shared connection pool. Every query goes through query()/withTransaction()
 * so values are always passed as bound parameters, never interpolated into SQL.
 */
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: 'Z',
})

/** @returns {Promise<[unknown, unknown]>} mysql2 result tuple: [rows, fields] */
export function query(sql, params = []) {
  return pool.query(sql, params)
}

/** Verify the database is reachable before the HTTP server starts. */
export async function testConnection() {
  const [rows] = await query('SELECT 1 AS ok')
  return rows?.[0]?.ok === 1
}

/**
 * Run several parameterized queries on one connection atomically.
 * The callback receives a mysql2 PoolConnection with the same .query(sql, params) API.
 */
export async function withTransaction(handler) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const result = await handler(connection)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function closePool() {
  await pool.end()
}

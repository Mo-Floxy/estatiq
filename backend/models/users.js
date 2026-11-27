import { query } from '../config/db.js'
import { buildInsert, buildUpdate } from '../utils/sql.js'

const INSERTABLE = ['id', 'name', 'email', 'password_hash', 'role', 'phone', 'avatar', 'is_demo']
const UPDATABLE = ['name', 'email', 'password_hash', 'role', 'phone', 'avatar', 'is_demo']

export async function findById(id) {
  const [rows] = await query('SELECT * FROM users WHERE id = ? LIMIT 1', [id])
  return rows[0] ?? null
}

export async function findByEmail(email) {
  const [rows] = await query('SELECT * FROM users WHERE email = ? LIMIT 1', [email])
  return rows[0] ?? null
}

export async function create(data) {
  const insert = buildInsert(data, INSERTABLE)
  await query(`INSERT INTO users (${insert.columns}) VALUES (${insert.placeholders})`, insert.values)
  return findById(data.id)
}

export async function updateById(id, patch) {
  const update = buildUpdate(patch, UPDATABLE)
  if (!update) return false
  const [result] = await query(`UPDATE users ${update.sql} WHERE id = ?`, [...update.values, id])
  return result.affectedRows > 0
}

export async function remove(id) {
  const [result] = await query('DELETE FROM users WHERE id = ?', [id])
  return result.affectedRows > 0
}

function buildSearch(search, role) {
  const clauses = []
  const params = []
  if (search) {
    clauses.push('(name LIKE ? OR email LIKE ?)')
    params.push(`%${search}%`, `%${search}%`)
  }
  if (role) {
    clauses.push('role = ?')
    params.push(role)
  }
  return { clause: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params }
}

export async function list({ search = '', role, limit = 20, offset = 0 } = {}) {
  const { clause, params } = buildSearch(search, role)
  const [rows] = await query(
    `SELECT id, name, email, role, phone, avatar, is_demo, created_at
     FROM users ${clause}
     ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  )
  return rows
}

export async function count({ search = '', role } = {}) {
  const { clause, params } = buildSearch(search, role)
  const [rows] = await query(`SELECT COUNT(*) AS total FROM users ${clause}`, params)
  return Number(rows[0].total)
}

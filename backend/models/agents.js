import { query } from '../config/db.js'
import { buildInsert, buildUpdate } from '../utils/sql.js'

const INSERTABLE = ['id', 'user_id', 'name', 'title', 'location', 'experience', 'phone', 'email', 'image', 'bio', 'is_demo']
const UPDATABLE = ['user_id', 'name', 'title', 'location', 'experience', 'phone', 'email', 'image', 'bio', 'is_demo']

const SELECT = `
  SELECT a.*,
         (SELECT COUNT(*) FROM properties p
          WHERE p.agent_id = a.id AND p.status = 'published' AND p.approval_status = 'approved') AS listing_count
  FROM agents a`

export async function list({ search = '', limit = 20, offset = 0 } = {}) {
  const clauses = []
  const params = []
  if (search) {
    clauses.push('(a.name LIKE ? OR a.location LIKE ? OR a.email LIKE ?)')
    params.push(`%${search}%`, `%${search}%`, `%${search}%`)
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
  const [rows] = await query(
    `${SELECT} ${where} ORDER BY a.experience DESC, a.name ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  )
  return rows
}

export async function count({ search = '' } = {}) {
  const params = search ? [`%${search}%`, `%${search}%`, `%${search}%`] : []
  const where = search ? 'WHERE (name LIKE ? OR location LIKE ? OR email LIKE ?)' : ''
  const [rows] = await query(`SELECT COUNT(*) AS total FROM agents ${where}`, params)
  return Number(rows[0].total)
}

export async function findById(id) {
  const [rows] = await query(`${SELECT} WHERE a.id = ? LIMIT 1`, [id])
  return rows[0] ?? null
}

export async function findByUserId(userId) {
  const [rows] = await query('SELECT * FROM agents WHERE user_id = ? LIMIT 1', [userId])
  return rows[0] ?? null
}

export async function findByEmail(email) {
  const [rows] = await query('SELECT * FROM agents WHERE email = ? LIMIT 1', [email])
  return rows[0] ?? null
}

export async function create(data) {
  const insert = buildInsert(data, INSERTABLE)
  await query(`INSERT INTO agents (${insert.columns}) VALUES (${insert.placeholders})`, insert.values)
  return findById(data.id)
}

export async function updateById(id, patch) {
  const update = buildUpdate(patch, UPDATABLE)
  if (!update) return false
  const [result] = await query(`UPDATE agents ${update.sql} WHERE id = ?`, [...update.values, id])
  return result.affectedRows > 0
}

export async function remove(id) {
  const [result] = await query('DELETE FROM agents WHERE id = ?', [id])
  return result.affectedRows > 0
}

/** Published listings for an agent profile, used by GET /api/agents/:id. */
export async function listedProperties(agentId) {
  const [rows] = await query(
    `SELECT * FROM properties
     WHERE agent_id = ? AND status = 'published' AND approval_status = 'approved'
     ORDER BY featured DESC, created_at DESC`,
    [agentId],
  )
  return rows
}

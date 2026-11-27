import { query } from '../config/db.js'
import { buildInsert } from '../utils/sql.js'

const INSERTABLE = ['id', 'property_id', 'agent_id', 'user_id', 'name', 'email', 'subject', 'message', 'status']

const SELECT = `
  SELECT i.*, p.title AS property_title
  FROM inquiries i
  LEFT JOIN properties p ON p.id = i.property_id`

export async function findById(id) {
  const [rows] = await query(`${SELECT} WHERE i.id = ? LIMIT 1`, [id])
  return rows[0] ?? null
}

export async function create(data) {
  const insert = buildInsert(data, INSERTABLE)
  await query(`INSERT INTO inquiries (${insert.columns}) VALUES (${insert.placeholders})`, insert.values)
  return findById(data.id)
}

export async function list(viewer) {
  if (viewer?.role === 'admin' || viewer?.role === 'agent') {
    const [rows] = await query(`${SELECT} ORDER BY i.created_at DESC`)
    return rows
  }

  if (viewer?.id) {
    // Public submissions are matched by email so a visitor still sees enquiries
    // they made before signing in.
    const [rows] = await query(
      `${SELECT} WHERE i.user_id = ? OR (i.user_id IS NULL AND i.email = ?)
       ORDER BY i.created_at DESC`,
      [viewer.id, viewer.email],
    )
    return rows
  }

  return []
}

export async function updateStatus(id, status) {
  const [result] = await query('UPDATE inquiries SET status = ? WHERE id = ?', [status, id])
  return result.affectedRows > 0
}

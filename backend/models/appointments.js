import { query } from '../config/db.js'
import { buildInsert } from '../utils/sql.js'

const INSERTABLE = ['id', 'property_id', 'agent_id', 'user_id', 'name', 'email', 'phone', 'date', 'time', 'message', 'status']

const SELECT = `
  SELECT a.*, p.title AS property_title, p.city AS property_city
  FROM viewing_appointments a
  LEFT JOIN properties p ON p.id = a.property_id`

export async function findById(id) {
  const [rows] = await query(`${SELECT} WHERE a.id = ? LIMIT 1`, [id])
  return rows[0] ?? null
}

export async function create(data) {
  const insert = buildInsert(data, INSERTABLE)
  await query(`INSERT INTO viewing_appointments (${insert.columns}) VALUES (${insert.placeholders})`, insert.values)
  return findById(data.id)
}

export async function list(viewer) {
  if (viewer?.role === 'admin' || viewer?.role === 'agent') {
    const [rows] = await query(`${SELECT} ORDER BY a.date ASC, a.time ASC, a.created_at DESC`)
    return rows
  }

  if (viewer?.id) {
    const [rows] = await query(
      `${SELECT} WHERE a.user_id = ? OR (a.user_id IS NULL AND a.email = ?)
       ORDER BY a.date ASC, a.time ASC, a.created_at DESC`,
      [viewer.id, viewer.email],
    )
    return rows
  }

  return []
}

export async function updateStatus(id, status) {
  const [result] = await query('UPDATE viewing_appointments SET status = ? WHERE id = ?', [status, id])
  return result.affectedRows > 0
}

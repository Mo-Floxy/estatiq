import { query } from '../config/db.js'
import { fetchImages } from './properties.js'

export async function listForUser(userId) {
  const [rows] = await query(
    `SELECT p.*,
            c.slug AS category_slug, c.name AS category_name,
            a.name AS agent_name, a.title AS agent_title, a.image AS agent_image,
            f.created_at AS favorited_at
     FROM favorites f
     INNER JOIN properties p ON p.id = f.property_id
     LEFT JOIN property_categories c ON c.id = p.category_id
     LEFT JOIN agents a ON a.id = p.agent_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC`,
    [userId],
  )
  const images = await fetchImages(rows.map((row) => row.id))
  return rows.map((row) => ({ ...row, images: images.get(row.id) ?? [] }))
}

/** INSERT IGNORE keeps repeated saves idempotent; affectedRows === 0 means already saved. */
export async function add(userId, propertyId) {
  const [result] = await query(
    'INSERT IGNORE INTO favorites (user_id, property_id) VALUES (?, ?)',
    [userId, propertyId],
  )
  return result.affectedRows > 0
}

export async function remove(userId, propertyId) {
  const [result] = await query(
    'DELETE FROM favorites WHERE user_id = ? AND property_id = ?',
    [userId, propertyId],
  )
  return result.affectedRows > 0
}

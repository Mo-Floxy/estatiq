import { query, withTransaction } from '../config/db.js'
import { fetchImages } from './properties.js'

export const MAX_COMPARISON_ITEMS = 3

export async function listForUser(userId) {
  const [rows] = await query(
    `SELECT p.*,
            c.slug AS category_slug, c.name AS category_name,
            a.name AS agent_name, a.title AS agent_title, a.image AS agent_image,
            pc.created_at AS compared_at
     FROM property_comparisons pc
     INNER JOIN properties p ON p.id = pc.property_id
     LEFT JOIN property_categories c ON c.id = p.category_id
     LEFT JOIN agents a ON a.id = p.agent_id
     WHERE pc.user_id = ?
     ORDER BY pc.created_at DESC`,
    [userId],
  )
  const images = await fetchImages(rows.map((row) => row.id))
  return rows.map((row) => ({ ...row, images: images.get(row.id) ?? [] }))
}

/**
 * Lock the user row so concurrent requests cannot both slip past the 3-item cap.
 * Returns a status the controller maps to 200/409 without throwing from the model.
 */
export async function add(userId, propertyId) {
  return withTransaction(async (connection) => {
    await connection.query('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId])

    const [existingRows] = await connection.query(
      'SELECT 1 AS found FROM property_comparisons WHERE user_id = ? AND property_id = ? LIMIT 1',
      [userId, propertyId],
    )
    if (existingRows.length) return { status: 'exists' }

    const [countRows] = await connection.query(
      'SELECT COUNT(*) AS total FROM property_comparisons WHERE user_id = ?',
      [userId],
    )
    const total = Number(countRows[0].total)
    if (total >= MAX_COMPARISON_ITEMS) return { status: 'limit', total }

    await connection.query(
      'INSERT INTO property_comparisons (user_id, property_id) VALUES (?, ?)',
      [userId, propertyId],
    )
    return { status: 'added', total: total + 1 }
  })
}

export async function remove(userId, propertyId) {
  const [result] = await query(
    'DELETE FROM property_comparisons WHERE user_id = ? AND property_id = ?',
    [userId, propertyId],
  )
  return result.affectedRows > 0
}

export async function clear(userId) {
  const [result] = await query('DELETE FROM property_comparisons WHERE user_id = ?', [userId])
  return result.affectedRows > 0
}

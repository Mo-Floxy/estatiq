import { query, withTransaction } from '../config/db.js'
import { buildInsert, buildUpdate } from '../utils/sql.js'
import { clampInt } from '../utils/http.js'

const BASE_SELECT = `
  SELECT p.*,
         c.slug AS category_slug,
         c.name AS category_name,
         a.name AS agent_name,
         a.title AS agent_title,
         a.image AS agent_image,
         (SELECT COUNT(*) FROM favorites f WHERE f.property_id = p.id) AS favorite_count
  FROM properties p
  LEFT JOIN property_categories c ON c.id = p.category_id
  LEFT JOIN agents a ON a.id = p.agent_id`

const INSERTABLE = [
  'id', 'title', 'description', 'price', 'currency', 'listing_type', 'category_id',
  'property_type', 'address', 'city', 'country', 'state', 'bedrooms', 'bathrooms',
  'size', 'latitude', 'longitude', 'features', 'panoramas', 'agent_id', 'status',
  'approval_status', 'featured', 'verified', 'demo', 'created_at',
]

const UPDATABLE = [
  'title', 'description', 'price', 'currency', 'listing_type', 'category_id',
  'property_type', 'address', 'city', 'country', 'state', 'bedrooms', 'bathrooms',
  'size', 'latitude', 'longitude', 'features', 'panoramas', 'agent_id', 'status',
  'approval_status', 'featured', 'verified', 'demo',
]

const SORTS = {
  newest: 'p.created_at DESC, p.id DESC',
  'price-asc': 'p.price ASC, p.id ASC',
  'price-desc': 'p.price DESC, p.id DESC',
  featured: 'p.featured DESC, p.created_at DESC',
}

const PUBLIC_ONLY = "p.status = 'published' AND p.approval_status = 'approved'"

function canView(row, viewer) {
  if (row.status === 'published' && row.approval_status === 'approved') return true
  if (!viewer) return false
  if (viewer.role === 'admin') return true
  return viewer.role === 'agent' && Boolean(viewer.agentId) && row.agent_id === viewer.agentId
}

function buildWhere(filters, viewer) {
  const clauses = []
  const params = []

  if (viewer?.role === 'admin') {
    // Admins may inspect every listing, including pending and rejected ones.
  } else if (viewer?.role === 'agent' && viewer.agentId) {
    clauses.push(`(${PUBLIC_ONLY} OR p.agent_id = ?)`)
    params.push(viewer.agentId)
  } else {
    clauses.push(PUBLIC_ONLY)
  }

  if (filters.location) {
    const term = `%${String(filters.location).trim()}%`
    clauses.push('(p.title LIKE ? OR p.city LIKE ? OR p.country LIKE ? OR p.address LIKE ?)')
    params.push(term, term, term, term)
  }
  if (filters.listingType && filters.listingType !== 'all') {
    clauses.push('p.listing_type = ?')
    params.push(filters.listingType)
  }
  if (filters.category) {
    clauses.push('c.slug = ?')
    params.push(filters.category)
  }
  if (filters.minPrice !== undefined && filters.minPrice !== null && filters.minPrice !== '') {
    clauses.push('p.price >= ?')
    params.push(filters.minPrice)
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== null && filters.maxPrice !== '') {
    clauses.push('p.price <= ?')
    params.push(filters.maxPrice)
  }
  if (filters.bedrooms) {
    clauses.push('p.bedrooms >= ?')
    params.push(filters.bedrooms)
  }
  if (filters.bathrooms) {
    clauses.push('p.bathrooms >= ?')
    params.push(filters.bathrooms)
  }
  if (filters.minSize !== undefined && filters.minSize !== null && filters.minSize !== '') {
    clauses.push('p.size >= ?')
    params.push(filters.minSize)
  }
  if (filters.verifiedOnly === true) {
    clauses.push('p.verified = 1')
  }
  if (filters.featured === true) {
    clauses.push('p.featured = 1')
  }
  if (filters.agentId) {
    clauses.push('p.agent_id = ?')
    params.push(filters.agentId)
  }
  if (filters.status) {
    clauses.push('p.status = ?')
    params.push(filters.status)
  }

  // Every requested amenity must exist on the listing (AND semantics).
  for (const amenity of filters.amenities ?? []) {
    clauses.push('EXISTS (SELECT 1 FROM property_amenities pa WHERE pa.property_id = p.id AND pa.amenity = ?)')
    params.push(amenity)
  }

  return { clause: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params }
}

/** Fetch images for many properties in one query to avoid N+1 calls. */
export async function fetchImages(ids) {
  const map = new Map()
  if (!ids.length) return map

  const placeholders = ids.map(() => '?').join(', ')
  const [rows] = await query(
    `SELECT id, property_id, url, alt_text, is_primary, sort_order
     FROM property_images
     WHERE property_id IN (${placeholders})
     ORDER BY property_id, is_primary DESC, sort_order ASC, id ASC`,
    ids,
  )
  for (const row of rows) {
    if (!map.has(row.property_id)) map.set(row.property_id, [])
    map.get(row.property_id).push(row)
  }
  return map
}

export async function list(filters = {}, viewer = null) {
  const { clause, params } = buildWhere(filters, viewer)
  const loadMore = filters.loadMore !== undefined && filters.loadMore !== null && filters.loadMore !== ''
  const limit = clampInt(loadMore ? filters.loadMore : filters.limit, 1, 500, 12)
  const page = loadMore && filters.page === undefined ? 1 : clampInt(filters.page, 1, 100000, 1)
  const offset = (page - 1) * limit

  const [rows] = await query(
    `${BASE_SELECT} ${clause} ORDER BY ${SORTS[filters.sort] ?? SORTS.newest} LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  )
  const [countRows] = await query(
    `SELECT COUNT(*) AS total FROM properties p
     LEFT JOIN property_categories c ON c.id = p.category_id
     ${clause}`,
    params,
  )
  const imagesByProperty = await fetchImages(rows.map((row) => row.id))
  const total = Number(countRows[0].total)

  return {
    rows,
    imagesByProperty,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit), hasMore: offset + rows.length < total },
  }
}

export async function findRawById(id) {
  const [rows] = await query(`${BASE_SELECT} WHERE p.id = ? LIMIT 1`, [id])
  return rows[0] ?? null
}

export async function findVisibleById(id, viewer = null) {
  const row = await findRawById(id)
  return row && canView(row, viewer) ? row : null
}

export async function findByStatus(status, viewer = null) {
  const { clause, params } = buildWhere({ status }, viewer)
  const [rows] = await query(`${BASE_SELECT} ${clause} ORDER BY p.created_at DESC`, params)
  return rows
}

export async function getRelations(id, similarLimit = 4) {
  const [imageRows] = await query(
    `SELECT id, property_id, url, alt_text, is_primary, sort_order
     FROM property_images WHERE property_id = ?
     ORDER BY is_primary DESC, sort_order ASC, id ASC`,
    [id],
  )
  const [amenityRows] = await query(
    'SELECT amenity FROM property_amenities WHERE property_id = ? ORDER BY amenity ASC',
    [id],
  )
  const [agentRows] = await query(
    `SELECT a.* FROM agents a
     INNER JOIN properties p ON p.agent_id = a.id
     WHERE p.id = ? LIMIT 1`,
    [id],
  )
  const [similarRows] = await query(
    `${BASE_SELECT}
     WHERE ${PUBLIC_ONLY}
       AND p.id <> ?
       AND (p.category_id = (SELECT category_id FROM properties WHERE id = ?)
            OR p.city = (SELECT city FROM properties WHERE id = ?))
     ORDER BY p.featured DESC, p.created_at DESC
     LIMIT ?`,
    [id, id, id, similarLimit],
  )
  const similarImages = await fetchImages(similarRows.map((row) => row.id))

  return {
    images: imageRows,
    amenities: amenityRows,
    agent: agentRows[0] ?? null,
    similar: similarRows.map((row) => ({ ...row, images: similarImages.get(row.id) ?? [] })),
  }
}

function normalizeImages(images) {
  return (images ?? [])
    .map((image) => (typeof image === 'string' ? image : image?.url))
    .filter((url) => Boolean(url))
}

async function replaceImages(connection, propertyId, images) {
  await connection.query('DELETE FROM property_images WHERE property_id = ?', [propertyId])
  const urls = normalizeImages(images)
  for (let index = 0; index < urls.length; index += 1) {
    await connection.query(
      `INSERT INTO property_images (property_id, url, alt_text, is_primary, sort_order)
       VALUES (?, ?, ?, ?, ?)`,
      [propertyId, urls[index], '', index === 0 ? 1 : 0, index],
    )
  }
}

async function replaceAmenities(connection, propertyId, amenities) {
  await connection.query('DELETE FROM property_amenities WHERE property_id = ?', [propertyId])
  const unique = [...new Set((amenities ?? []).map((item) => String(item).trim()).filter(Boolean))]
  for (const amenity of unique) {
    await connection.query(
      'INSERT INTO property_amenities (property_id, amenity) VALUES (?, ?)',
      [propertyId, amenity],
    )
  }
}

export async function create(data) {
  return withTransaction(async (connection) => {
    const insert = buildInsert(data, INSERTABLE)
    await connection.query(
      `INSERT INTO properties (${insert.columns}) VALUES (${insert.placeholders})`,
      insert.values,
    )
    await replaceImages(connection, data.id, data.images)
    await replaceAmenities(connection, data.id, data.amenities)
    return data.id
  })
}

export async function update(id, { patch, images, amenities }) {
  return withTransaction(async (connection) => {
    const updateClause = patch ? buildUpdate(patch, UPDATABLE) : null
    if (updateClause) {
      await connection.query(
        `UPDATE properties ${updateClause.sql} WHERE id = ?`,
        [...updateClause.values, id],
      )
    }
    if (images !== undefined) await replaceImages(connection, id, images)
    if (amenities !== undefined) await replaceAmenities(connection, id, amenities)
    return findRawById(id)
  })
}

export async function remove(id) {
  const [result] = await query('DELETE FROM properties WHERE id = ?', [id])
  return result.affectedRows > 0
}

export async function setApproval(id, decision, reason = null) {
  const status = decision === 'approve' ? 'published' : 'rejected'
  const approvalStatus = decision === 'approve' ? 'approved' : 'rejected'
  const [result] = await query(
    'UPDATE properties SET status = ?, approval_status = ?, rejection_reason = ? WHERE id = ?',
    [status, approvalStatus, decision === 'reject' ? reason : null, id],
  )
  return result.affectedRows > 0
}

export async function setFeatured(id, featured) {
  const [result] = await query('UPDATE properties SET featured = ? WHERE id = ?', [featured ? 1 : 0, id])
  return result.affectedRows > 0
}

export async function findCategoryBySlug(slug) {
  const [rows] = await query(
    'SELECT id, slug, name, icon, image, description FROM property_categories WHERE slug = ? LIMIT 1',
    [slug],
  )
  return rows[0] ?? null
}

export async function listCategories() {
  const [rows] = await query(
    'SELECT id, slug, name, icon, image, description FROM property_categories ORDER BY name ASC',
  )
  return rows
}

/** Locations are derived from published properties; no separate table is needed. */
export async function listLocations() {
  const [rows] = await query(
    `SELECT p.city AS name,
            MAX(p.country) AS country,
            COUNT(*) AS count,
            (SELECT pi.url
             FROM property_images pi
             WHERE pi.property_id = (
               SELECT p2.id FROM properties p2
               WHERE p2.city = p.city AND p2.status = 'published' AND p2.approval_status = 'approved'
               ORDER BY p2.featured DESC, p2.created_at DESC LIMIT 1
             )
             ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image
     FROM properties p
     WHERE p.status = 'published' AND p.approval_status = 'approved' AND p.city <> ''
     GROUP BY p.city
     ORDER BY count DESC, p.city ASC`,
  )
  return rows.map((row) => ({
    name: row.name,
    country: row.country ?? '',
    image: row.image ?? null,
    count: Number(row.count),
    description: `Explore ESTATIQ listings in ${row.name}${row.country ? `, ${row.country}` : ''}.`,
  }))
}

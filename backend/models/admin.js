import { query } from '../config/db.js'
import { count as countUsers, list as listUsers, remove as removeUser, updateById as updateUser } from './users.js'
import { findByStatus } from './properties.js'
import { list as listInquiries } from './inquiries.js'

async function countFrom(sql, params = []) {
  const [rows] = await query(sql, params)
  return Number(rows[0].total)
}

export async function stats() {
  const [recentRows] = await query(
    `SELECT i.*, p.title AS property_title
     FROM inquiries i LEFT JOIN properties p ON p.id = i.property_id
     ORDER BY i.created_at DESC LIMIT 5`,
  )

  const [totalProperties, totalUsers, totalAgents, pendingApprovals, publishedListings] = await Promise.all([
    countFrom('SELECT COUNT(*) AS total FROM properties'),
    countFrom('SELECT COUNT(*) AS total FROM users'),
    countFrom('SELECT COUNT(*) AS total FROM agents'),
    countFrom("SELECT COUNT(*) AS total FROM properties WHERE status = 'pending_approval'"),
    countFrom("SELECT COUNT(*) AS total FROM properties WHERE status = 'published' AND approval_status = 'approved'"),
  ])

  return {
    totalProperties,
    totalUsers,
    totalAgents,
    pendingApprovals,
    publishedListings,
    recentInquiries: recentRows,
  }
}

export async function users({ search, limit, offset }) {
  const [rows, total] = await Promise.all([
    listUsers({ search, limit, offset }),
    countUsers({ search }),
  ])
  return { rows, total }
}

export async function setUserRole(id, role) {
  return updateUser(id, { role })
}

export async function deleteUser(id) {
  return removeUser(id)
}

export function pendingProperties() {
  // Explicit admin viewer bypasses the public-only visibility clause.
  return findByStatus('pending_approval', { role: 'admin' })
}

export function inquiries() {
  // An admin sees every enquiry regardless of who submitted it.
  return listInquiries({ role: 'admin' })
}

import { ApiError, clampInt, success } from '../utils/http.js'
import { serializeInquiry, serializeProperty, serializeUser } from '../utils/serializers.js'
import * as admin from '../models/admin.js'
import * as users from '../models/users.js'
import { fetchImages } from '../models/properties.js'

export async function stats(_req, res) {
  const result = await admin.stats()
  return success(res, {
    totalProperties: result.totalProperties,
    totalUsers: result.totalUsers,
    totalAgents: result.totalAgents,
    pendingApprovals: result.pendingApprovals,
    publishedListings: result.publishedListings,
    recentInquiries: result.recentInquiries.map(serializeInquiry),
  })
}

export async function listUsers(req, res) {
  const search = String(req.query.search ?? '').trim()
  const page = clampInt(req.query.page, 1, 100000, 1)
  const limit = clampInt(req.query.limit, 1, 50, 20)
  const offset = (page - 1) * limit

  const { rows, total } = await admin.users({ search, limit, offset })
  return success(res, rows.map(serializeUser), {
    meta: { page, limit, total, totalPages: Math.ceil(total / limit), hasMore: offset + rows.length < total },
  })
}

export async function updateUserRole(req, res) {
  if (req.params.id === req.user.id && req.body.role !== 'admin') {
    throw new ApiError(400, 'You cannot remove your own admin access.', [
      { field: 'role', message: 'Another administrator must change this role.' },
    ])
  }

  const user = await users.findById(req.params.id)
  if (!user) throw new ApiError(404, 'User not found.')

  await admin.setUserRole(user.id, req.body.role)
  return success(res, serializeUser(await users.findById(user.id)), { meta: { message: 'Role updated.' } })
}

export async function deleteUser(req, res) {
  if (req.params.id === req.user.id) {
    throw new ApiError(400, 'You cannot delete your own account.', [
      { field: 'id', message: 'Ask another administrator to remove this account.' },
    ])
  }

  const removed = await admin.deleteUser(req.params.id)
  if (!removed) throw new ApiError(404, 'User not found.')
  return success(res, { id: req.params.id, message: 'User removed.' })
}

export async function pendingProperties(_req, res) {
  const rows = await admin.pendingProperties()
  const images = await fetchImages(rows.map((row) => row.id))
  return success(res, rows.map((row) => serializeProperty(row, { images: images.get(row.id) ?? [] })), {
    meta: { count: rows.length },
  })
}

export async function inquiries(_req, res) {
  const rows = await admin.inquiries()
  return success(res, rows.map(serializeInquiry), { meta: { count: rows.length } })
}

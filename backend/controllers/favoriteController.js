import { ApiError, success } from '../utils/http.js'
import { serializeProperty } from '../utils/serializers.js'
import { viewerFromRequest } from '../utils/viewer.js'
import * as favorites from '../models/favorites.js'
import * as properties from '../models/properties.js'

export async function list(req, res) {
  const rows = await favorites.listForUser(req.user.id)
  return success(res, rows.map((row) => serializeProperty(row, { images: row.images })), {
    meta: { count: rows.length },
  })
}

export async function add(req, res) {
  const viewer = await viewerFromRequest(req)
  const property = await properties.findVisibleById(req.params.propertyId, viewer)
  if (!property) throw new ApiError(404, 'Property not found or no longer available.')

  const added = await favorites.add(req.user.id, property.id)
  if (!added) {
    throw new ApiError(409, 'This property is already in your saved list.', [
      { field: 'propertyId', message: 'Remove it first if you want to save it again.' },
    ])
  }

  return success(
    res,
    { propertyId: property.id, saved: true },
    { status: 201, meta: { message: 'Saved to your favorites.' } },
  )
}

export async function remove(req, res) {
  const removed = await favorites.remove(req.user.id, req.params.propertyId)
  if (!removed) {
    throw new ApiError(404, 'This property was not in your saved list.', [
      { field: 'propertyId', message: 'Unknown favorite.' },
    ])
  }
  return success(res, { propertyId: req.params.propertyId, saved: false })
}

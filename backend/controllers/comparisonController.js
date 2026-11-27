import { ApiError, success } from '../utils/http.js'
import { serializeProperty } from '../utils/serializers.js'
import { viewerFromRequest } from '../utils/viewer.js'
import * as comparisons from '../models/comparisons.js'
import * as properties from '../models/properties.js'

async function currentComparison(userId) {
  const rows = await comparisons.listForUser(userId)
  return {
    items: rows.map((row) => serializeProperty(row, { images: row.images })),
    meta: { count: rows.length, maxItems: comparisons.MAX_COMPARISON_ITEMS },
  }
}

export async function list(req, res) {
  const result = await currentComparison(req.user.id)
  return success(res, result.items, { meta: result.meta })
}

export async function add(req, res) {
  const viewer = await viewerFromRequest(req)
  const property = await properties.findVisibleById(req.params.propertyId, viewer)
  if (!property) throw new ApiError(404, 'Property not found or no longer available.')

  const result = await comparisons.add(req.user.id, property.id)
  if (result.status === 'exists') {
    throw new ApiError(409, 'This property is already in your comparison.', [
      { field: 'propertyId', message: 'Remove it first if you want to add it again.' },
    ])
  }
  if (result.status === 'limit') {
    throw new ApiError(409, 'You can compare up to three properties. Remove one first.', [
      { field: 'propertyId', message: 'Maximum of three comparison items reached.' },
    ])
  }

  const current = await currentComparison(req.user.id)
  return success(res, current.items, { status: 201, meta: current.meta })
}

export async function remove(req, res) {
  const removed = await comparisons.remove(req.user.id, req.params.propertyId)
  if (!removed) {
    throw new ApiError(404, 'This property was not in your comparison.', [
      { field: 'propertyId', message: 'Unknown comparison item.' },
    ])
  }
  const current = await currentComparison(req.user.id)
  return success(res, current.items, { meta: current.meta })
}

export async function clear(req, res) {
  await comparisons.clear(req.user.id)
  return success(res, { cleared: true }, { meta: { message: 'Comparison cleared.' } })
}

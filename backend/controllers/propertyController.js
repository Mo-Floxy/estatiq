import crypto from 'node:crypto'
import { ApiError, isTrue, success } from '../utils/http.js'
import { serializeAgent, serializeProperty } from '../utils/serializers.js'
import { viewerFromRequest } from '../utils/viewer.js'
import * as properties from '../models/properties.js'
import * as agents from '../models/agents.js'

const FIELD_MAP = {
  title: 'title',
  description: 'description',
  price: 'price',
  currency: 'currency',
  listingType: 'listing_type',
  category: 'category_id',
  propertyType: 'property_type',
  address: 'address',
  city: 'city',
  country: 'country',
  state: 'state',
  bedrooms: 'bedrooms',
  bathrooms: 'bathrooms',
  size: 'size',
  latitude: 'latitude',
  longitude: 'longitude',
  features: 'features',
  panoramas: 'panoramas',
  verified: 'verified',
}

function toDbPatch(body) {
  const patch = {}
  for (const [field, column] of Object.entries(FIELD_MAP)) {
    if (body[field] === undefined) continue
    patch[column] =
      field === 'features' || field === 'panoramas' ? JSON.stringify(body[field]) : body[field]
  }
  return patch
}

function splitList(value) {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

async function detail(id, viewer) {
  const row = await properties.findVisibleById(id, viewer)
  if (!row) throw new ApiError(404, 'Property not found or no longer available.')

  const relations = await properties.getRelations(row.id)
  const data = serializeProperty(row, {
    images: relations.images,
    amenities: relations.amenities,
    similar: relations.similar,
    includeImageDetails: true,
  })
  if (relations.agent) data.agent = serializeAgent(relations.agent)
  return data
}

async function requireEditable(req) {
  const row = await properties.findRawById(req.params.id)
  if (!row) throw new ApiError(404, 'Property not found.')

  if (req.user.role === 'admin') {
    return { row, viewer: await viewerFromRequest(req), actingAgentId: row.agent_id }
  }

  const profile = await agents.findByUserId(req.user.id)
  if (!profile || row.agent_id !== profile.id) {
    throw new ApiError(403, 'You can only manage listings assigned to your agent profile.')
  }
  return { row, viewer: await viewerFromRequest(req), actingAgentId: profile.id }
}

export async function list(req, res) {
  const viewer = await viewerFromRequest(req)
  const filters = {
    location: req.query.location,
    listingType: req.query.listingType ?? 'all',
    category: req.query.category,
    minPrice: req.query.minPrice,
    maxPrice: req.query.maxPrice,
    bedrooms: Number(req.query.bedrooms ?? 0),
    bathrooms: Number(req.query.bathrooms ?? 0),
    minSize: req.query.minSize,
    amenities: splitList(req.query.amenities),
    verifiedOnly: isTrue(req.query.verifiedOnly),
    featured: isTrue(req.query.featured),
    agentId: req.query.agentId,
    status: viewer?.role === 'admin' || viewer?.role === 'agent' ? req.query.status : undefined,
    sort: req.query.sort ?? 'newest',
    page: req.query.page,
    limit: req.query.limit,
    loadMore: req.query.loadMore,
  }

  const result = await properties.list(filters, viewer)
  return success(
    res,
    result.rows.map((row) => serializeProperty(row, { images: result.imagesByProperty.get(row.id) ?? [] })),
    { meta: result.meta },
  )
}

export async function get(req, res) {
  const viewer = await viewerFromRequest(req)
  return success(res, await detail(req.params.id, viewer))
}

export async function create(req, res) {
  const category = await properties.findCategoryBySlug(req.body.category)
  if (!category) {
    throw new ApiError(400, 'Unknown property category.', [
      { field: 'category', message: 'Choose one of the categories returned by /api/categories.' },
    ])
  }

  let agentId = null
  if (req.user.role === 'agent') {
    const profile = await agents.findByUserId(req.user.id)
    if (!profile) {
      throw new ApiError(403, 'No agent profile is linked to your account. Ask an administrator to create one.')
    }
    agentId = profile.id
  } else if (req.body.agentId) {
    const selected = await agents.findById(req.body.agentId)
    if (!selected) {
      throw new ApiError(400, 'The selected agent does not exist.', [{ field: 'agentId', message: 'Unknown agent.' }])
    }
    agentId = selected.id
  }

  const id = `est-${crypto.randomUUID()}`
  const patch = toDbPatch(req.body)
  await properties.create({
    ...patch,
    id,
    category_id: category.id,
    agent_id: agentId,
    currency: req.body.currency ?? 'USD',
    property_type: req.body.propertyType ?? '',
    country: req.body.country ?? '',
    state: req.body.state ?? '',
    bedrooms: req.body.bedrooms ?? 0,
    bathrooms: req.body.bathrooms ?? 0,
    size: req.body.size ?? 0,
    status: 'pending_approval',
    approval_status: 'pending',
    featured: 0,
    verified: 0,
    demo: 0,
    images: req.body.images ?? [],
    amenities: req.body.amenities ?? [],
  })

  const viewer = await viewerFromRequest(req)
  return success(res, await detail(id, viewer), {
    status: 201,
    meta: { message: 'Listing submitted for administrator approval.' },
  })
}

export async function update(req, res) {
  const { row, viewer } = await requireEditable(req)
  const patch = toDbPatch(req.body)

  if (req.body.category) {
    const category = await properties.findCategoryBySlug(req.body.category)
    if (!category) {
      throw new ApiError(400, 'Unknown property category.', [{ field: 'category', message: 'Unknown category.' }])
    }
    patch.category_id = category.id
  }

  if (req.body.agentId && req.user.role === 'admin') {
    const selected = await agents.findById(req.body.agentId)
    if (!selected) {
      throw new ApiError(400, 'The selected agent does not exist.', [{ field: 'agentId', message: 'Unknown agent.' }])
    }
    patch.agent_id = selected.id
  }

  if (req.user.role !== 'admin') {
    // Agents cannot grant themselves "verified" status.
    delete patch.verified
    if (row.status === 'published' || row.status === 'rejected') {
      patch.status = 'pending_approval'
      patch.approval_status = 'pending'
    }
  }

  const hasRelationChanges = req.body.images !== undefined || req.body.amenities !== undefined
  if (!Object.keys(patch).length && !hasRelationChanges) {
    throw new ApiError(400, 'No changes were supplied.', [
      { field: 'body', message: 'Provide at least one field to update.' },
    ])
  }

  await properties.update(row.id, {
    patch,
    images: req.body.images,
    amenities: req.body.amenities,
  })

  const reapprovalRequired = req.user.role !== 'admin' && (row.status === 'published' || row.status === 'rejected')
  return success(res, await detail(row.id, viewer), {
    meta: reapprovalRequired
      ? { reapprovalRequired: true, message: 'Your changes were sent for re-approval.' }
      : { message: 'Listing updated successfully.' },
  })
}

export async function remove(req, res) {
  const { row } = await requireEditable(req)
  await properties.remove(row.id)
  return success(res, { id: row.id, message: 'Listing removed successfully.' })
}

export async function approve(req, res) {
  const { decision, reason } = req.body
  const existing = await properties.findRawById(req.params.id)
  if (!existing) throw new ApiError(404, 'Property not found.')

  await properties.setApproval(existing.id, decision, reason)
  const viewer = await viewerFromRequest(req)
  return success(res, await detail(existing.id, viewer), {
    meta: {
      message:
        decision === 'approve'
          ? 'Listing approved and published.'
          : 'Listing rejected and hidden from the public collection.',
    },
  })
}

export async function setFeatured(req, res) {
  const existing = await properties.findRawById(req.params.id)
  if (!existing) throw new ApiError(404, 'Property not found.')

  await properties.setFeatured(existing.id, req.body.featured)
  const viewer = await viewerFromRequest(req)
  return success(res, await detail(existing.id, viewer), {
    meta: { message: req.body.featured ? 'Listing featured.' : 'Listing removed from featured.' },
  })
}

export async function categories(_req, res) {
  return success(res, await properties.listCategories())
}

export async function locations(_req, res) {
  return success(res, await properties.listLocations())
}

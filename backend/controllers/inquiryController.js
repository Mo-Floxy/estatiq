import crypto from 'node:crypto'
import { ApiError, success } from '../utils/http.js'
import { serializeInquiry } from '../utils/serializers.js'
import { viewerFromRequest } from '../utils/viewer.js'
import * as inquiries from '../models/inquiries.js'
import * as properties from '../models/properties.js'
import * as agents from '../models/agents.js'

const ALLOWED_STATUSES = ['pending', 'contacted', 'resolved', 'closed']

export async function create(req, res) {
  // Public submissions may only reference listings in the public collection.
  const property = await properties.findVisibleById(req.body.propertyId, null)
  if (!property) {
    throw new ApiError(404, 'Property not found or no longer available.', [
      { field: 'propertyId', message: 'Choose a published listing.' },
    ])
  }

  let agentId = req.body.agentId ?? property.agent_id ?? null
  if (agentId) {
    const agent = await agents.findById(agentId)
    if (!agent) {
      throw new ApiError(400, 'The selected agent does not exist.', [{ field: 'agentId', message: 'Unknown agent.' }])
    }
  }

  const inquiry = await inquiries.create({
    id: `inq-${crypto.randomUUID()}`,
    property_id: property.id,
    agent_id: agentId,
    user_id: req.user?.id ?? null,
    name: String(req.body.name).trim(),
    email: String(req.body.email).trim().toLowerCase(),
    subject: req.body.subject ? String(req.body.subject).trim() : property.title,
    message: String(req.body.message).trim(),
    status: 'pending',
  })

  return success(res, serializeInquiry(inquiry), {
    status: 201,
    meta: { message: 'Your inquiry has been sent. An advisor will be in touch.' },
  })
}

export async function list(req, res) {
  const viewer = await viewerFromRequest(req)
  const rows = await inquiries.list(viewer)
  return success(res, rows.map(serializeInquiry), { meta: { count: rows.length } })
}

export async function updateStatus(req, res) {
  const status = String(req.body.status).trim()
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid inquiry status.', [
      { field: 'status', message: `Use one of: ${ALLOWED_STATUSES.join(', ')}.` },
    ])
  }

  const existing = await inquiries.findById(req.params.id)
  if (!existing) throw new ApiError(404, 'Inquiry not found.')

  await inquiries.updateStatus(existing.id, status)
  return success(res, serializeInquiry(await inquiries.findById(existing.id)), { meta: { message: 'Status updated.' } })
}

import crypto from 'node:crypto'
import { ApiError, success } from '../utils/http.js'
import { serializeAppointment } from '../utils/serializers.js'
import { viewerFromRequest } from '../utils/viewer.js'
import * as appointments from '../models/appointments.js'
import * as properties from '../models/properties.js'
import * as agents from '../models/agents.js'

const ALLOWED_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled']

export async function create(req, res) {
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

  const time = String(req.body.time).length === 5 ? `${req.body.time}:00` : String(req.body.time)
  const appointment = await appointments.create({
    id: `apt-${crypto.randomUUID()}`,
    property_id: property.id,
    agent_id: agentId,
    user_id: req.user?.id ?? null,
    name: String(req.body.name).trim(),
    email: String(req.body.email).trim().toLowerCase(),
    phone: req.body.phone ? String(req.body.phone).trim() : '',
    date: req.body.date,
    time,
    message: req.body.message ? String(req.body.message).trim() : '',
    status: 'pending',
  })

  return success(res, serializeAppointment(appointment), {
    status: 201,
    meta: { message: 'Viewing request received. An advisor will confirm the time.' },
  })
}

export async function list(req, res) {
  const viewer = await viewerFromRequest(req)
  const rows = await appointments.list(viewer)
  return success(res, rows.map(serializeAppointment), { meta: { count: rows.length } })
}

export async function updateStatus(req, res) {
  const status = String(req.body.status).trim()
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid appointment status.', [
      { field: 'status', message: `Use one of: ${ALLOWED_STATUSES.join(', ')}.` },
    ])
  }

  const existing = await appointments.findById(req.params.id)
  if (!existing) throw new ApiError(404, 'Appointment not found.')

  await appointments.updateStatus(existing.id, status)
  return success(res, serializeAppointment(await appointments.findById(existing.id)), {
    meta: { message: 'Status updated.' },
  })
}

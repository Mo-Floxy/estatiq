import bcrypt from 'bcrypt'
import crypto from 'node:crypto'
import { withTransaction } from '../config/db.js'
import { ApiError, clampInt, success } from '../utils/http.js'
import { serializeAgent, serializeProperty } from '../utils/serializers.js'
import * as agents from '../models/agents.js'
import * as users from '../models/users.js'
import { fetchImages } from '../models/properties.js'

const SALT_ROUNDS = 12

export async function list(req, res) {
  const search = String(req.query.search ?? '').trim()
  const page = clampInt(req.query.page, 1, 100000, 1)
  const limit = clampInt(req.query.limit, 1, 50, 12)
  const offset = (page - 1) * limit

  const [rows, total] = await Promise.all([
    agents.list({ search, limit, offset }),
    agents.count({ search }),
  ])

  return success(res, rows.map(serializeAgent), {
    meta: { page, limit, total, totalPages: Math.ceil(total / limit), hasMore: offset + rows.length < total },
  })
}

export async function get(req, res) {
  const agent = await agents.findById(req.params.id)
  if (!agent) throw new ApiError(404, 'Agent not found.')

  const listings = await agents.listedProperties(agent.id)
  const images = await fetchImages(listings.map((row) => row.id))
  return success(
    res,
    {
      ...serializeAgent(agent),
      properties: listings.map((row) => serializeProperty(row, { images: images.get(row.id) ?? [] })),
    },
  )
}

/** Admin-only: optionally creates a login for the new agent when a password is supplied. */
export async function create(req, res) {
  const name = String(req.body.name).trim()
  const email = req.body.email ? String(req.body.email).trim().toLowerCase() : ''
  const password = req.body.password

  if (password && !email) {
    throw new ApiError(400, 'An email address is required to create an agent login.', [
      { field: 'email', message: 'Provide an email when a password is supplied.' },
    ])
  }
  if (email && (await users.findByEmail(email))) {
    throw new ApiError(409, 'An account with this email already exists.', [{ field: 'email', message: 'Use another email.' }])
  }
  if (email && (await agents.findByEmail(email))) {
    throw new ApiError(409, 'An agent with this email already exists.', [{ field: 'email', message: 'Use another email.' }])
  }

  const passwordHash = password ? await bcrypt.hash(password, SALT_ROUNDS) : null
  const agentId = `agent-${crypto.randomUUID()}`

  const created = await withTransaction(async (connection) => {
    let userId = null
    if (password) {
      userId = `usr-${crypto.randomUUID()}`
      await connection.query(
        `INSERT INTO users (id, name, email, password_hash, role, phone, is_demo)
         VALUES (?, ?, ?, ?, 'agent', ?, 0)`,
        [userId, name, email, passwordHash, req.body.phone ?? ''],
      )
    }

    await connection.query(
      `INSERT INTO agents (id, user_id, name, title, location, experience, phone, email, image, bio, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        agentId,
        userId,
        name,
        req.body.title ?? 'Property Advisor',
        req.body.location ?? '',
        req.body.experience ?? 0,
        req.body.phone ?? '',
        email || null,
        req.body.image ?? null,
        req.body.bio ?? '',
      ],
    )
    return agents.findById(agentId)
  })

  return success(res, serializeAgent(created), { status: 201 })
}

export async function update(req, res) {
  const agent = await agents.findById(req.params.id)
  if (!agent) throw new ApiError(404, 'Agent not found.')

  if (req.user.role !== 'admin') {
    const own = await agents.findByUserId(req.user.id)
    if (!own || own.id !== agent.id) {
      throw new ApiError(403, 'You can only update your own agent profile.')
    }
  }

  const patch = {}
  for (const field of ['name', 'title', 'location', 'experience', 'phone', 'bio', 'image']) {
    if (req.body[field] !== undefined) patch[field] = req.body[field]
  }

  if (req.body.email !== undefined) {
    const email = String(req.body.email).trim().toLowerCase()
    const userConflict = await users.findByEmail(email)
    if (userConflict && userConflict.id !== agent.user_id) {
      throw new ApiError(409, 'An account with this email already exists.', [{ field: 'email', message: 'Use another email.' }])
    }
    const agentConflict = await agents.findByEmail(email)
    if (agentConflict && agentConflict.id !== agent.id) {
      throw new ApiError(409, 'An agent with this email already exists.', [{ field: 'email', message: 'Use another email.' }])
    }
    patch.email = email
    // Keep a linked login in sync with the public profile email.
    if (agent.user_id) {
      await users.updateById(agent.user_id, { email })
    }
  }

  if (!Object.keys(patch).length) {
    throw new ApiError(400, 'No changes were supplied.', [
      { field: 'body', message: 'Provide at least one field to update.' },
    ])
  }

  await agents.updateById(agent.id, patch)
  return success(res, serializeAgent(await agents.findById(agent.id)), { meta: { message: 'Agent profile updated.' } })
}

/** Admin-only. Linked user accounts are downgraded to 'user' in the same transaction. */
export async function remove(req, res) {
  const agent = await agents.findById(req.params.id)
  if (!agent) throw new ApiError(404, 'Agent not found.')

  await withTransaction(async (connection) => {
    // A deleted agent must not leave published listings claiming an assignee.
    await connection.query(
      "UPDATE properties SET status = 'archived', approval_status = 'rejected' WHERE agent_id = ? AND status = 'published'",
      [agent.id],
    )
    await connection.query('DELETE FROM agents WHERE id = ?', [agent.id])
    if (agent.user_id) {
      await connection.query(
        "UPDATE users SET role = 'user' WHERE id = ? AND role = 'agent'",
        [agent.user_id],
      )
    }
  })

  return success(res, { id: agent.id, message: 'Agent profile removed.' })
}

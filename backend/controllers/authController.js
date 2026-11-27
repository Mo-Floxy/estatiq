import bcrypt from 'bcrypt'
import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { ApiError, success } from '../utils/http.js'
import { serializeUser } from '../utils/serializers.js'
import * as users from '../models/users.js'

const SALT_ROUNDS = 12

function tokenFor(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email, name: user.name },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  )
}

function sessionFor(user) {
  return { token: tokenFor(user), user: serializeUser(user) }
}

/** Registration can never create an agent or admin account. */
export async function register(req, res) {
  const email = String(req.body.email).trim().toLowerCase()
  if (await users.findByEmail(email)) {
    throw new ApiError(409, 'An account with this email already exists.', [
      { field: 'email', message: 'Try signing in or use a different email address.' },
    ])
  }

  const passwordHash = await bcrypt.hash(req.body.password, SALT_ROUNDS)
  const user = await users.create({
    id: `usr-${crypto.randomUUID()}`,
    name: String(req.body.name).trim(),
    email,
    password_hash: passwordHash,
    role: 'user',
    phone: req.body.phone ? String(req.body.phone).trim() : '',
    is_demo: 0,
  })

  return success(res, sessionFor(user), { status: 201 })
}

export async function login(req, res) {
  const email = String(req.body.email).trim().toLowerCase()
  const user = await users.findByEmail(email)
  const passwordMatches = user?.password_hash
    ? await bcrypt.compare(String(req.body.password), user.password_hash)
    : false

  // Deliberately identical messages to avoid revealing which emails exist.
  if (!user || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.', [
      { field: 'password', message: 'Check your credentials and try again.' },
    ])
  }

  return success(res, sessionFor(user))
}

export async function me(req, res) {
  const user = await users.findById(req.user.id)
  if (!user) throw new ApiError(404, 'Account not found.')
  return success(res, serializeUser(user))
}

export async function updateProfile(req, res) {
  const patch = {}
  if (req.body.name !== undefined) patch.name = String(req.body.name).trim()
  if (req.body.phone !== undefined) patch.phone = String(req.body.phone).trim()

  if (!Object.keys(patch).length) {
    throw new ApiError(400, 'No profile changes were supplied.', [
      { field: 'name', message: 'Provide a name or phone number.' },
    ])
  }

  await users.updateById(req.user.id, patch)
  const user = await users.findById(req.user.id)
  return success(res, serializeUser(user), { meta: { message: 'Profile updated successfully.' } })
}

export async function changePassword(req, res) {
  const user = await users.findById(req.user.id)
  if (!user) throw new ApiError(404, 'Account not found.')

  const currentMatches = user.password_hash
    ? await bcrypt.compare(String(req.body.currentPassword), user.password_hash)
    : false
  if (!currentMatches) {
    throw new ApiError(400, 'Current password is incorrect.', [
      { field: 'currentPassword', message: 'Check your current password.' },
    ])
  }

  const passwordHash = await bcrypt.hash(req.body.newPassword, SALT_ROUNDS)
  await users.updateById(user.id, { password_hash: passwordHash })
  return success(res, { message: 'Password updated successfully.' })
}

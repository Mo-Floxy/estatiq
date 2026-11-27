import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { ApiError } from '../utils/http.js'
import { findById } from '../models/users.js'

/** Verify the Bearer token and resolve the CURRENT user (so role changes take effect). */
export async function authenticate(req, res, next) {
  try {
    const header = req.get('authorization') ?? ''
    const match = /^Bearer\s+(.+)$/i.exec(header)
    if (!match) {
      throw new ApiError(401, 'Authentication required. Please sign in.', [
        { field: 'authorization', message: 'A Bearer token is required.' },
      ])
    }

    let payload
    try {
      payload = jwt.verify(match[1].trim(), env.jwtSecret)
    } catch {
      throw new ApiError(401, 'Your session has expired or is invalid. Please sign in again.')
    }

    if (!payload?.sub) {
      throw new ApiError(401, 'This token is invalid. Please sign in again.')
    }

    const user = await findById(payload.sub)
    if (!user) {
      throw new ApiError(401, 'This account no longer exists. Please sign in again.')
    }

    req.user = {
      id: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    }
    return next()
  } catch (error) {
    return next(error)
  }
}

/** Use on public routes that personalise results when a valid token is supplied. */
export function optionalAuthenticate(req, res, next) {
  if (!req.get('authorization')) return next()
  return authenticate(req, res, next)
}

/** Server-side role guard: authorize('admin'), authorize('agent', 'admin'), etc. */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'))
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action.', [
          { field: 'role', message: `Requires one of: ${roles.join(', ')}.` },
        ]),
      )
    }
    return next()
  }
}

export function notFound(req, res, next) {
  return next(new ApiError(404, `The requested endpoint ${req.method} ${req.originalUrl} was not found.`))
}

/** Convert library/database errors into the shared { success:false, error } envelope. */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  let status = err.status ?? err.statusCode ?? 500
  let message = err.message ?? 'Something went wrong. Please try again later.'
  let details = err.details

  if (err.name === 'MulterError') {
    status = 400
    details = [{ field: 'images', message: err.message }]
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Each image must be 5 MB or smaller.'
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected upload field. Use "images" (multiple) or "image" (single).'
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'You can upload at most 10 images at once.'
    } else {
      message = 'The image upload could not be completed.'
    }
  }

  if (err.type === 'entity.parse.failed') {
    status = 400
    message = 'The request body contains invalid JSON.'
    details = undefined
  }

  if (err.code === 'ER_DUP_ENTRY') {
    status = 409
    message = 'A record with these details already exists.'
    details = undefined
  } else if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW') {
    status = 400
    message = 'A related record does not exist. Check the supplied IDs.'
    details = undefined
  } else if (err.code === 'ER_DATA_TOO_LONG') {
    status = 400
    message = 'One or more values are too long for the database.'
    details = undefined
  } else if (err.code === 'ER_TRUNCATED_WRONG_VALUE') {
    status = 400
    message = 'One or more values are in an invalid format.'
    details = undefined
  }

  if (status >= 500) {
    console.error('[ESTATIQ] Unhandled error:', err)
    message = 'Something went wrong on our end. Please try again later.'
    details = undefined
  }

  return res.status(status).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {}),
    },
  })
}

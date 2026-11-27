/** Error class understood by middleware/auth.js errorHandler. */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
    if (Error.captureStackTrace) Error.captureStackTrace(this, ApiError)
  }
}

/** Uniform success envelope: { success: true, data, meta? }. */
export function success(res, data, options = {}) {
  const { status = 200, meta } = options
  return res.status(status).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
  })
}

/** Forward rejected promises from async route handlers to Express error middleware. */
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next)

/** Parse MySQL JSON columns whether mysql2 returned an object or a raw string. */
export function parseJson(value, fallback = []) {
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value !== 'string') return value
  try {
    const parsed = JSON.parse(value)
    return parsed === null || parsed === undefined ? fallback : parsed
  } catch {
    return fallback
  }
}

/** Accept booleans from JSON bodies and from query strings. */
export function isTrue(value) {
  return value === true || value === 1 || value === '1' || String(value).toLowerCase() === 'true'
}

/** Clamp numeric query parameters to a safe range. */
export function clampInt(value, min, max, fallback) {
  const parsed = Number.parseInt(value, 10)
  if (Number.isNaN(parsed)) return fallback
  return Math.min(Math.max(parsed, min), max)
}

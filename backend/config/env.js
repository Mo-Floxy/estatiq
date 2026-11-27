import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const backendRoot = path.resolve(currentDir, '..')

dotenv.config({ path: path.join(backendRoot, '.env') })

const REQUIRED = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'CORS_ORIGIN', 'UPLOAD_DIR']

const missing = REQUIRED.filter((key) => !String(process.env[key] ?? '').trim())
if (missing.length) {
  throw new Error(
    `Missing required environment variable(s): ${missing.join(', ')}. ` +
      'Copy backend/.env.example to backend/.env and fill in the values.',
  )
}

const jwtSecret = String(process.env.JWT_SECRET).trim()
if (jwtSecret.length < 16 || /^(replace|changeme|your)_/i.test(jwtSecret)) {
  throw new Error('JWT_SECRET must be a long random secret of at least 16 characters (see .env.example).')
}

const jwtExpiresIn = String(process.env.JWT_EXPIRES_IN).trim()
if (!/^\d+\s*(s|m|h|d)$/i.test(jwtExpiresIn)) {
  throw new Error('JWT_EXPIRES_IN must be a duration such as 7d, 12h or 3600s.')
}

const port = Number(process.env.PORT ?? 5000)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.')
}

const dbPort = Number(process.env.DB_PORT ?? 3306)
if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
  throw new Error('DB_PORT must be an integer between 1 and 65535.')
}

const corsOrigins = String(process.env.CORS_ORIGIN)
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean)

if (!corsOrigins.length) {
  throw new Error('CORS_ORIGIN must contain at least one origin (or * for development).')
}
for (const origin of corsOrigins) {
  if (origin !== '*' && !/^https?:\/\/[^\s/]+/i.test(origin)) {
    throw new Error(`CORS_ORIGIN contains an invalid origin: "${origin}". Use https://host:port values.`)
  }
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  db: {
    host: String(process.env.DB_HOST).trim(),
    port: dbPort,
    user: String(process.env.DB_USER).trim(),
    password: String(process.env.DB_PASSWORD ?? ''),
    database: String(process.env.DB_NAME).trim(),
  },
  jwtSecret,
  jwtExpiresIn,
  corsOrigins,
  uploadDir: path.resolve(backendRoot, String(process.env.UPLOAD_DIR).trim()),
})

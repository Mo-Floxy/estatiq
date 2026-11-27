import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import { env } from './config/env.js'
import { uploadsDir } from './middleware/upload.js'
import { ApiError } from './utils/http.js'
import { errorHandler, notFound } from './middleware/auth.js'
import routes from './routes/index.js'

const app = express()

app.disable('x-powered-by')
// Trust a single reverse proxy so rate limiting sees the client IP.
app.set('trust proxy', 1)

app.use(
  helmet({
    // Listing images are loaded by a frontend on a different origin.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)

const allowedOrigins = new Set(env.corsOrigins)
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has('*') || allowedOrigins.has(origin)) {
        return callback(null, true)
      }
      return callback(new ApiError(403, 'This origin is not allowed to access the ESTATIQ API.'))
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many authentication attempts. Please wait a few minutes and try again.' },
  },
})
app.use('/api/auth', authLimiter)

app.use(
  '/uploads',
  express.static(uploadsDir, {
    index: false,
    dotfiles: 'deny',
    fallthrough: true,
    maxAge: '7d',
  }),
)

app.use('/api', routes)

app.use(notFound)
app.use(errorHandler)

export default app

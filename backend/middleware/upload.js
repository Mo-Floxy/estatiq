import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import multer from 'multer'
import { env } from '../config/env.js'
import { ApiError } from '../utils/http.js'

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
export const MAX_UPLOAD_FILES = 10

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
}

/** Absolute directory shared with the static /uploads route in app.js. */
export const uploadsDir = env.uploadDir
fs.mkdirSync(uploadsDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadsDir),
  filename: (_req, file, callback) => {
    // The original filename is never used: generated names are safe and unique.
    const extension = ALLOWED_TYPES[file.mimetype] ?? '.bin'
    callback(null, `${Date.now()}-${crypto.randomUUID()}${extension}`)
  },
})

function fileFilter(_req, file, callback) {
  if (!ALLOWED_TYPES[file.mimetype]) {
    return callback(
      new ApiError(400, 'Unsupported image type.', [
        { field: 'images', message: 'Only JPEG, PNG, WebP and AVIF images are accepted.' },
      ]),
    )
  }
  return callback(null, true)
}

const parser = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: MAX_UPLOAD_FILES },
})

/** Accepts either `images` (multiple) or `image` (single) multipart fields. */
export const uploadImages = parser.fields([
  { name: 'images', maxCount: MAX_UPLOAD_FILES },
  { name: 'image', maxCount: 1 },
])

export function collectUploadedFiles(req) {
  return [...(req.files?.images ?? []), ...(req.files?.image ?? [])]
}

export function describeUploads(req) {
  return collectUploadedFiles(req).map((file) => ({
    url: `/uploads/${file.filename}`,
    filename: file.filename,
    originalName: path.basename(file.originalname),
    mimetype: file.mimetype,
    size: file.size,
  }))
}

import { ApiError, success } from '../utils/http.js'
import { describeUploads } from '../middleware/upload.js'

/** Multer runs before this handler; see routes/upload.js for auth + role guards. */
export function storeImages(req, res) {
  const files = describeUploads(req)
  if (!files.length) {
    throw new ApiError(400, 'Choose at least one image to upload.', [
      { field: 'images', message: 'Attach one or more JPEG, PNG, WebP or AVIF files.' },
    ])
  }

  return success(
    res,
    { urls: files.map((file) => file.url), files },
    { status: 201, meta: { message: `${files.length} image(s) uploaded.` } },
  )
}

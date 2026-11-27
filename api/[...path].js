/**
 * Vercel Function entry point for the ESTATIQ REST API.
 *
 * The Express app already mounts its routes under /api and serves uploaded
 * images from /uploads, so Vercel only needs to hand the request to it.
 * Rewrites in vercel.json send /uploads/* through this function as
 * /api/uploads/*; normalize that prefix back before Express sees the request.
 */
import app from '../backend/app.js'

export default function handler(req, res) {
  if (req.url?.startsWith('/api/uploads/')) {
    req.url = req.url.replace(/^\/api/, '')
  }
  return app(req, res)
}

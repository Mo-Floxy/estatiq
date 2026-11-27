import { findByUserId } from '../models/agents.js'

/**
 * Build the visibility context for a request.
 * Unauthenticated visitors (!req.user) can only see published + approved listings.
 * Agents can additionally see their own pending/rejected listings; admins see all.
 */
export async function viewerFromRequest(req) {
  if (!req.user) return null

  let agentId = null
  if (req.user.role === 'agent') {
    const profile = await findByUserId(req.user.id)
    agentId = profile?.id ?? null
  }

  return {
    id: req.user.id,
    role: req.user.role,
    email: req.user.email,
    name: req.user.name,
    agentId,
  }
}

/**
 * REST API client for ESTATIQ.
 *
 * All backend access goes through this module. If the API is unreachable in
 * local development or in production when no API URL is configured, pages fall
 * back to clearly-labelled demo data so the UI remains usable.
 */

const configuredUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
// In production we only call an API that has been explicitly configured. Without
// one, every page falls back to the clearly-labelled demo data instead of making
// failing requests to the visitor's localhost.
const API_URL = configuredUrl || (import.meta.env.PROD ? '' : 'http://localhost:5000/api')
const HAS_BACKEND = Boolean(API_URL)
const TOKEN_KEY = 'estatiq:token'

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export function getAuthToken() {
  return window.localStorage.getItem(TOKEN_KEY)
}

export function setAuthToken(token) {
  if (token) window.localStorage.setItem(TOKEN_KEY, token)
  else window.localStorage.removeItem(TOKEN_KEY)
}

export function clearAuthToken() {
  window.localStorage.removeItem(TOKEN_KEY)
}

async function request(path, { method = 'GET', body, auth = false, params } = {}) {
  if (!HAS_BACKEND) {
    throw new ApiError('REST API is not configured for this deployment.', 0)
  }

  const url = new URL(`${API_URL}${path}`, window.location.origin)
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '' || value === false) return
      if (Array.isArray(value)) {
        if (value.length) url.searchParams.set(key, value.join(','))
      } else {
        url.searchParams.set(key, String(value))
      }
    })
  }

  const headers = { Accept: 'application/json' }
  if (auth) {
    const token = getAuthToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let payload = body
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(url, { method, headers, body: payload })
  } catch (error) {
    throw new ApiError('Unable to reach the ESTATIQ API. Please try again shortly.', 0)
  }

  let json = null
  try {
    json = await response.json()
  } catch {
    json = null
  }

  if (!response.ok) {
    const message = json?.error?.message || json?.message || `Request failed (${response.status})`
    throw new ApiError(message, response.status, json?.error?.details || null)
  }

  return json?.data ?? json ?? null
}

export const api = {
  auth: {
    register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
    login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
    me: () => request('/auth/me', { auth: true }),
    updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: payload, auth: true }),
    changePassword: (payload) => request('/auth/password', {
      method: 'PUT',
      body: { ...payload, confirmPassword: payload.confirmPassword ?? payload.newPassword },
      auth: true,
    }),
  },
  properties: {
    list: (params = {}) => request('/properties', { params }),
    get: (id) => request(`/properties/${id}`),
    similar: (id) => request(`/properties/${id}/similar`),
    create: (payload) => request('/properties', { method: 'POST', body: payload, auth: true }),
    update: (id, payload) => request(`/properties/${id}`, { method: 'PUT', body: payload, auth: true }),
    remove: (id) => request(`/properties/${id}`, { method: 'DELETE', auth: true }),
    approve: (id, decision) => request(`/properties/${id}/approval`, { method: 'PATCH', body: { decision }, auth: true }),
    setFeatured: (id, featured) => request(`/properties/${id}/featured`, { method: 'PATCH', body: { featured }, auth: true }),
  },
  categories: () => request('/categories'),
  locations: () => request('/locations'),
  agents: {
    list: () => request('/agents'),
    get: (id) => request(`/agents/${id}`),
  },
  favorites: {
    list: () => request('/favorites', { auth: true }),
    add: (id) => request(`/favorites/${id}`, { method: 'POST', auth: true }),
    remove: (id) => request(`/favorites/${id}`, { method: 'DELETE', auth: true }),
  },
  comparison: {
    list: () => request('/comparison', { auth: true }),
    add: (id) => request(`/comparison/${id}`, { method: 'POST', auth: true }),
    remove: (id) => request(`/comparison/${id}`, { method: 'DELETE', auth: true }),
    clear: () => request('/comparison', { method: 'DELETE', auth: true }),
  },
  inquiries: {
    create: (payload) => request('/inquiries', { method: 'POST', body: payload }),
    list: () => request('/inquiries', { auth: true }),
    setStatus: (id, status) => request(`/inquiries/${id}/status`, { method: 'PATCH', body: { status }, auth: true }),
  },
  appointments: {
    create: (payload) => request('/appointments', { method: 'POST', body: payload }),
    list: () => request('/appointments', { auth: true }),
    setStatus: (id, status) => request(`/appointments/${id}/status`, { method: 'PATCH', body: { status }, auth: true }),
  },
  admin: {
    stats: () => request('/admin/stats', { auth: true }),
    users: () => request('/admin/users', { auth: true }),
    setUserRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PATCH', body: { role }, auth: true }),
    removeUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE', auth: true }),
    pendingProperties: () => request('/admin/properties/pending', { auth: true }),
    inquiries: () => request('/admin/inquiries', { auth: true }),
  },
  upload: (formData) => request('/upload', { method: 'POST', body: formData, auth: true }),
}

export const isNetworkError = (error) => error instanceof ApiError && error.status === 0

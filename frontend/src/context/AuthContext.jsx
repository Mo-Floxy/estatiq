import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, clearAuthToken, getAuthToken, isNetworkError, setAuthToken } from '../services/api'

/**
 * ESTATIQ authentication.
 *
 * API-first (JWT + bcrypt on the Express backend). When the API is not running
 * in local development, these methods fall back to the Phase 1 local demo
 * account store so the frontend stays usable. Production never uses the
 * fallback because the API is always reachable.
 */

const USERS_KEY = 'estatiq:demo-users'
const SESSION_KEY = 'estatiq:demo-session'

const AuthContext = createContext(null)

function readJson(key, fallback) {
  try {
    const value = window.localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await window.crypto.subtle.digest('SHA-256', data)
  return toHex(digest)
}

export function validatePassword(password) {
  const checks = {
    length: (password || '').length >= 8,
    uppercase: /[A-Z]/.test(password || ''),
    lowercase: /[a-z]/.test(password || ''),
    number: /\d/.test(password || ''),
    special: /[^A-Za-z0-9]/.test(password || ''),
  }
  return { checks, valid: Object.values(checks).every(Boolean) }
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(() => readJson(USERS_KEY, []))
  const [user, setUser] = useState(() => readJson(SESSION_KEY, null))
  const [checkingSession, setCheckingSession] = useState(Boolean(getAuthToken()))

  useEffect(() => {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users))
  }, [users])

  useEffect(() => {
    if (user) window.localStorage.setItem(SESSION_KEY, JSON.stringify(user))
    else window.localStorage.removeItem(SESSION_KEY)
  }, [user])

  useEffect(() => {
    if (!getAuthToken()) {
      setCheckingSession(false)
      return
    }
    let active = true
    api.auth
      .me()
      .then((data) => {
        if (!active) return
        setUser(data?.user || data || null)
      })
      .catch((error) => {
        if (!active) return
        if (!isNetworkError(error)) clearAuthToken()
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })
    return () => {
      active = false
    }
  }, [])

  const register = useCallback(
    async ({ name, email, password }) => {
      const { valid } = validatePassword(password)
      if (!valid) throw new Error('Password does not meet all security requirements.')

      try {
        const data = await api.auth.register({ name, email, password })
        setAuthToken(data?.token)
        const nextUser = data?.user || data
        setUser(nextUser)
        return nextUser
      } catch (error) {
        if (!isNetworkError(error)) throw error
      }

      const normalizedEmail = email.trim().toLowerCase()
      if (users.some((entry) => entry.email === normalizedEmail)) {
        throw new Error('An account with this email already exists.')
      }
      const salt = window.crypto.randomUUID()
      const passwordHash = await hashPassword(password, salt)
      const newUser = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: normalizedEmail,
        role: 'user',
        phone: '',
        createdAt: new Date().toISOString(),
        salt,
        passwordHash,
        isDemo: true,
      }
      setUsers((current) => [...current, newUser])
      const { salt: _salt, passwordHash: _hash, ...safeUser } = newUser
      setUser(safeUser)
      return safeUser
    },
    [users],
  )

  const login = useCallback(
    async (email, password) => {
      try {
        const data = await api.auth.login(email, password)
        setAuthToken(data?.token)
        const nextUser = data?.user || data
        setUser(nextUser)
        return nextUser
      } catch (error) {
        if (!isNetworkError(error)) throw error
      }

      const normalizedEmail = email.trim().toLowerCase()
      const found = users.find((entry) => entry.email === normalizedEmail)
      if (!found) throw new Error('No account was found with that email address.')
      const candidate = await hashPassword(password, found.salt)
      if (candidate !== found.passwordHash) throw new Error('Incorrect password. Please try again.')
      const { salt: _salt, passwordHash: _hash, ...safeUser } = found
      setUser(safeUser)
      return safeUser
    },
    [users],
  )

  const loginAsDemo = useCallback(() => {
    clearAuthToken()
    const demoUser = {
      id: 'usr-demo',
      name: 'Demo Explorer',
      email: 'demo@estatiq.local',
      role: 'user',
      phone: '',
      createdAt: new Date().toISOString(),
      isDemo: true,
    }
    setUser(demoUser)
    return demoUser
  }, [])

  const logout = useCallback(() => {
    clearAuthToken()
    setUser(null)
  }, [])

  const updateProfile = useCallback(
    async (updates) => {
      if (!user) throw new Error('You must be signed in to update your profile.')
      if (getAuthToken()) {
        try {
          const data = await api.auth.updateProfile(updates)
          const updated = { ...user, ...(data?.user || updates) }
          setUser(updated)
          return updated
        } catch (error) {
          if (!isNetworkError(error)) throw error
        }
      }
      const updated = { ...user, ...updates }
      setUser(updated)
      setUsers((current) => current.map((entry) => (entry.id === user.id ? { ...entry, ...updates } : entry)))
      return updated
    },
    [user],
  )

  const changePassword = useCallback(
    async (currentPassword, newPassword) => {
      if (!user) throw new Error('You must be signed in to change your password.')
      const { valid } = validatePassword(newPassword)
      if (!valid) throw new Error('New password does not meet all security requirements.')

      if (getAuthToken()) {
        try {
          await api.auth.changePassword({ currentPassword, newPassword })
          return
        } catch (error) {
          if (!isNetworkError(error)) throw error
        }
      }

      const found = users.find((entry) => entry.id === user.id)
      if (!found) return
      const candidate = await hashPassword(currentPassword, found.salt)
      if (candidate !== found.passwordHash) throw new Error('Current password is incorrect.')
      const salt = window.crypto.randomUUID()
      const passwordHash = await hashPassword(newPassword, salt)
      setUsers((current) =>
        current.map((entry) => (entry.id === user.id ? { ...entry, salt, passwordHash } : entry)),
      )
    },
    [user, users],
  )

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      checkingSession,
      login,
      register,
      loginAsDemo,
      logout,
      updateProfile,
      changePassword,
    }),
    [user, checkingSession, login, register, loginAsDemo, logout, updateProfile, changePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}

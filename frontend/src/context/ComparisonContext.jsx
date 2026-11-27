import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getAuthToken, isNetworkError } from '../services/api'

const STORAGE_KEY = 'estatiq:comparison'
const MAX_ITEMS = 3
const ComparisonContext = createContext(null)

function readStoredComparison() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    const parsed = stored ? JSON.parse(stored) : []
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS).map(String) : []
  } catch {
    return []
  }
}

export function ComparisonProvider({ children }) {
  const [comparison, setComparison] = useState(readStoredComparison)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(comparison))
  }, [comparison])

  useEffect(() => {
    if (!getAuthToken()) return
    let active = true
    api.comparison
      .list()
      .then((data) => {
        if (!active || !data) return
        const items = Array.isArray(data) ? data : data.comparison || data.items || []
        const ids = items.map((item) => String(item.propertyId ?? item.property_id ?? item.id)).slice(0, MAX_ITEMS)
        if (ids.length) setComparison(ids)
      })
      .catch((error) => {
        if (!isNetworkError(error)) console.warn('Could not sync comparison:', error.message)
      })
    return () => {
      active = false
    }
  }, [])

  const toggleComparison = useCallback(
    (id) => {
      const propertyId = String(id)
      if (comparison.includes(propertyId)) {
        setComparison((current) => current.filter((item) => item !== propertyId))
        if (getAuthToken()) api.comparison.remove(propertyId).catch(() => {})
        return 'removed'
      }
      if (comparison.length >= MAX_ITEMS) return 'limit'

      setComparison((current) => [...current, propertyId])
      if (getAuthToken()) api.comparison.add(propertyId).catch(() => {})
      return 'added'
    },
    [comparison],
  )

  const removeFromComparison = useCallback((id) => {
    const propertyId = String(id)
    setComparison((current) => current.filter((item) => item !== propertyId))
    if (getAuthToken()) api.comparison.remove(propertyId).catch(() => {})
  }, [])

  const clearComparison = useCallback(() => {
    setComparison([])
    if (getAuthToken()) api.comparison.clear().catch(() => {})
  }, [])

  const isCompared = useCallback((id) => comparison.includes(String(id)), [comparison])

  const value = useMemo(
    () => ({
      comparison,
      comparisonCount: comparison.length,
      maxItems: MAX_ITEMS,
      toggleComparison,
      removeFromComparison,
      clearComparison,
      isCompared,
    }),
    [comparison, toggleComparison, removeFromComparison, clearComparison, isCompared],
  )

  return <ComparisonContext.Provider value={value}>{children}</ComparisonContext.Provider>
}

export function useComparison() {
  const context = useContext(ComparisonContext)
  if (!context) throw new Error('useComparison must be used inside ComparisonProvider')
  return context
}

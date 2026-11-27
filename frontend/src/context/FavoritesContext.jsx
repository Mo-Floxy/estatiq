import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getAuthToken, isNetworkError } from '../services/api'

const STORAGE_KEY = 'estatiq:favorites'
const FavoritesContext = createContext(null)

function readStoredFavorites() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    const parsed = stored ? JSON.parse(stored) : []
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState(readStoredFavorites)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    if (!getAuthToken()) return
    let active = true
    api.favorites
      .list()
      .then((data) => {
        if (!active || !data) return
        const items = Array.isArray(data) ? data : data.favorites || data.items || []
        const ids = items.map((item) => String(item.propertyId ?? item.property_id ?? item.id))
        if (ids.length) setFavorites(ids)
      })
      .catch((error) => {
        if (!isNetworkError(error)) console.warn('Could not sync favorites:', error.message)
      })
    return () => {
      active = false
    }
  }, [])

  const toggleFavorite = useCallback((id) => {
    const propertyId = String(id)
    const added = !favorites.includes(propertyId)
    setFavorites((current) =>
      added ? [...current, propertyId] : current.filter((item) => item !== propertyId),
    )

    if (getAuthToken()) {
      const call = added ? api.favorites.add(propertyId) : api.favorites.remove(propertyId)
      call.catch((error) => {
        if (!isNetworkError(error)) console.warn('Favorite sync failed:', error.message)
      })
    }
  }, [favorites])

  const removeFavorite = useCallback((id) => {
    const propertyId = String(id)
    setFavorites((current) => current.filter((item) => item !== propertyId))
    if (getAuthToken()) {
      api.favorites.remove(propertyId).catch((error) => {
        if (!isNetworkError(error)) console.warn('Favorite sync failed:', error.message)
      })
    }
  }, [])

  const isFavorite = useCallback((id) => favorites.includes(String(id)), [favorites])

  const value = useMemo(
    () => ({ favorites, favoriteCount: favorites.length, toggleFavorite, removeFavorite, isFavorite }),
    [favorites, toggleFavorite, removeFavorite, isFavorite],
  )

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export function useFavorites() {
  const context = useContext(FavoritesContext)
  if (!context) throw new Error('useFavorites must be used inside FavoritesProvider')
  return context
}

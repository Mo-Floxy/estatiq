import { useEffect, useMemo, useState } from 'react'
import { Grid3X3, LoaderCircle, Map as MapIcon, SlidersHorizontal } from 'lucide-react'
import EmptyState from '../components/EmptyState'
import MapView from '../components/MapView'
import PropertyCard from '../components/PropertyCard'
import { categories, properties as seedProperties } from '../data/seed'
import { api, isNetworkError } from '../services/api'
import { normalisePropertyList } from '../utils/normaliseProperty'
import '../styles/map-tour.css'

const initialFilters = { location: '', listingType: 'all', category: '' }

function extractProperties(payload) {
  if (Array.isArray(payload)) return payload
  if (payload && typeof payload === 'object') {
    for (const key of ['properties', 'items', 'results', 'data']) {
      if (Array.isArray(payload[key])) return payload[key]
    }
  }
  return []
}

/**
 * normaliseProperty maps missing coordinates to 0; MapView would otherwise pin
 * those rows at [0, 0]. Keep genuinely absent coordinates absent instead.
 */
function applyCoordinateFallbacks(rawList, normalised) {
  normalised.forEach((property, index) => {
    const raw = rawList[index]
    if (!raw) return
    if (raw.latitude == null && raw.lat == null) delete property.latitude
    if (raw.longitude == null && raw.lng == null) delete property.longitude
  })
  return normalised
}

export default function MapExplorer({ properties }) {
  const hasProp = Array.isArray(properties)
  const [apiProperties, setApiProperties] = useState(null)
  const [apiState, setApiState] = useState({
    status: hasProp ? 'ready' : 'loading',
    error: '',
    demo: false,
  })
  const [reloadKey, setReloadKey] = useState(0)

  const [filters, setFilters] = useState(initialFilters)
  const [view, setView] = useState('map')

  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const resetFilters = () => setFilters(initialFilters)

  useEffect(() => {
    if (hasProp) {
      setApiProperties(null)
      setApiState({ status: 'ready', error: '', demo: false })
      return undefined
    }

    let active = true
    setApiState({ status: 'loading', error: '', demo: false })

    api.properties
      .list({ limit: 500 })
      .then((payload) => {
        if (!active) return
        const raw = extractProperties(payload).filter(Boolean)
        const normalised = applyCoordinateFallbacks(raw, normalisePropertyList(raw))
        setApiProperties(normalised)
        setApiState({ status: 'ready', error: '', demo: false })
      })
      .catch((error) => {
        if (!active) return
        if (isNetworkError(error)) {
          setApiProperties(normalisePropertyList(seedProperties))
          setApiState({ status: 'ready', error: '', demo: true })
        } else {
          setApiProperties([])
          setApiState({
            status: 'error',
            error: error.message || 'Unable to load properties.',
            demo: false,
          })
        }
      })

    return () => {
      active = false
    }
  }, [hasProp, reloadKey])

  const source = useMemo(() => {
    if (hasProp) return normalisePropertyList(properties)
    return apiProperties || []
  }, [hasProp, properties, apiProperties])

  const filtered = useMemo(() => {
    const query = filters.location.trim().toLowerCase()

    return source.filter((property) => {
      const haystack = `${property.title || ''} ${property.city || ''} ${property.country || ''} ${property.address || ''}`.toLowerCase()
      if (query && !haystack.includes(query)) return false
      if (filters.listingType !== 'all' && property.listingType !== filters.listingType) return false
      if (filters.category && property.category !== filters.category) return false
      return true
    })
  }, [source, filters])

  const hasActiveFilters =
    Boolean(filters.location) || filters.listingType !== 'all' || Boolean(filters.category)

  return (
    <div className="map-explorer">
      <section className="page-hero page-hero--properties">
        <div className="container">
          <span className="eyebrow eyebrow--light">Location Discovery</span>
          <h1>Explore Properties on the Map</h1>
          <p>
            Browse the collection by city, listing type and category. Select a pin for a quick
            preview, or switch to the grid for a closer look at every home.
          </p>
        </div>
      </section>

      <div className="container map-explorer__main">
        {apiState.demo && (
          <div className="api-notice" role="status">
            API unavailable — showing development demo listings.
          </div>
        )}

        <div className="map-explorer__controls">
          <div className="filter-group">
            <label htmlFor="map-location">Location</label>
            <input
              id="map-location"
              type="text"
              value={filters.location}
              onChange={(event) => update('location', event.target.value)}
              placeholder="City, address or title"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="map-listing-type">Listing type</label>
            <select
              id="map-listing-type"
              value={filters.listingType}
              onChange={(event) => update('listingType', event.target.value)}
            >
              <option value="all">Buy and rent</option>
              <option value="buy">For sale</option>
              <option value="rent">For rent</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="map-category">Category</label>
            <select
              id="map-category"
              value={filters.category}
              onChange={(event) => update('category', event.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>

          <div className="filter-group map-explorer__view-control">
            <span className="map-explorer__control-label">View</span>
            <div className="map-explorer__toggle" role="group" aria-label="Results view">
              <button
                type="button"
                className={view === 'map' ? 'is-active' : ''}
                onClick={() => setView('map')}
                aria-pressed={view === 'map'}
              >
                <MapIcon size={15} /> Map
              </button>
              <button
                type="button"
                className={view === 'grid' ? 'is-active' : ''}
                onClick={() => setView('grid')}
                aria-pressed={view === 'grid'}
              >
                <Grid3X3 size={15} /> Grid
              </button>
            </div>
          </div>
        </div>

        <div className="properties-toolbar">
          <p className="properties-count">
            {apiState.status === 'loading' ? (
              'Loading properties…'
            ) : (
              <><strong>{filtered.length}</strong> {filtered.length === 1 ? 'property' : 'properties'} found</>
            )}
          </p>
          {hasActiveFilters && (
            <button type="button" className="btn btn--text" onClick={resetFilters}>
              <SlidersHorizontal size={14} /> Reset filters
            </button>
          )}
        </div>

        {apiState.status === 'loading' ? (
          <div className="empty-state" role="status">
            <span className="empty-state__icon"><LoaderCircle size={30} /></span>
            <h3>Loading properties…</h3>
            <p>Preparing the map and listings from the ESTATIQ API.</p>
          </div>
        ) : apiState.status === 'error' ? (
          <EmptyState
            title="Properties could not be loaded"
            message={apiState.error}
            actionLabel="Retry"
            onAction={() => setReloadKey((key) => key + 1)}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? 'No properties match these filters' : 'No properties available yet'}
            message={
              hasActiveFilters
                ? 'Try a different location, listing type or category to see more listings on the map.'
                : 'No published properties are available from the API yet. Please check back soon.'
            }
            actionLabel={hasActiveFilters ? 'Reset filters' : undefined}
            onAction={hasActiveFilters ? resetFilters : undefined}
          />
        ) : view === 'map' ? (
          <MapView properties={filtered} />
        ) : (
          <div className="map-explorer__grid">
            {filtered.map((property, index) => (
              <PropertyCard key={property.id} property={property} index={index} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

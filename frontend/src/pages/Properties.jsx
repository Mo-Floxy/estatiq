import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowUpDown, Check, Filter, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react'
import PropertyCard from '../components/PropertyCard'
import EmptyState from '../components/EmptyState'
import { amenityOptions, categories, properties as seedProperties } from '../data/seed'
import { api, isNetworkError } from '../services/api'
import { filterProperties } from '../utils/filterProperties'
import { normalisePropertyList } from '../utils/normaliseProperty'

const defaults = {
  location: '',
  listingType: 'all',
  category: '',
  minPrice: '',
  maxPrice: '',
  bedrooms: '0',
  bathrooms: '0',
  minSize: '',
  amenities: [],
  verifiedOnly: false,
  sort: 'newest',
}

function paramsToFilters(params) {
  return {
    location: params.get('location') || '',
    listingType: params.get('listingType') || 'all',
    category: params.get('category') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    bedrooms: params.get('bedrooms') || '0',
    bathrooms: params.get('bathrooms') || '0',
    minSize: params.get('minSize') || '',
    amenities: params.get('amenities') ? params.get('amenities').split(',') : [],
    verifiedOnly: params.get('verifiedOnly') === 'true',
    sort: params.get('sort') || 'newest',
  }
}

function filtersToParams(filters) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      if (value.length) params.set(key, value.join(','))
    } else if (value !== '' && value !== '0' && value !== 'all' && value !== false && value !== 'newest') {
      params.set(key, String(value))
    }
  })
  return params
}

function normaliseList(data) {
  const raw = Array.isArray(data) ? data : data?.properties || data?.items || data?.data || []
  const items = normalisePropertyList(raw)
  return { items, total: data?.total ?? items.length }
}

export default function Properties() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState(() => paramsToFilters(searchParams))
  const [visibleCount, setVisibleCount] = useState(9)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [remote, setRemote] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')

  const paramKey = searchParams.toString()

  useEffect(() => {
    setFilters(paramsToFilters(searchParams))
  }, [paramKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let active = true
    setLoading(true)
    setApiError('')

    const requestParams = filtersToParams(filters)
    api.properties
      .list(requestParams)
      .then((data) => {
        if (!active) return
        setRemote(normaliseList(data))
      })
      .catch((error) => {
        if (!active) return
        if (isNetworkError(error)) {
          setApiError('API unavailable — showing clearly-labelled development demo listings.')
          const { items } = normaliseList(null)
          setRemote({ items, total: 0 })
        } else {
          setApiError(error.message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [paramKey, filters]) // eslint-disable-line react-hooks/exhaustive-deps

  const usingApi = !apiError || !apiError.startsWith('API unavailable')
  const filtered = useMemo(() => {
    if (usingApi) return remote.items
    return filterProperties(seedProperties, filters)
  }, [usingApi, remote.items, filters])

  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))

  const applyFilters = () => {
    setSearchParams(filtersToParams(filters))
    setVisibleCount(9)
    setFiltersOpen(false)
  }

  const resetFilters = () => {
    setFilters(defaults)
    setSearchParams(new URLSearchParams())
    setVisibleCount(9)
  }

  const toggleAmenity = (amenity) => {
    update(
      'amenities',
      filters.amenities.includes(amenity)
        ? filters.amenities.filter((item) => item !== amenity)
        : [...filters.amenities, amenity],
    )
  }

  const applyAndUpdate = (key, value) => {
    const next = { ...filters, [key]: value }
    setFilters(next)
    setSearchParams(filtersToParams(next))
  }

  const hasActiveFilters =
    filters.location || filters.listingType !== 'all' || filters.category || filters.minPrice ||
    filters.maxPrice || filters.bedrooms !== '0' || filters.bathrooms !== '0' || filters.minSize ||
    filters.amenities.length || filters.verifiedOnly

  const filterPanel = (
    <div className="filter-panel__inner">
      <div className="filter-panel__head">
        <h3><SlidersHorizontal size={17} /> Filters</h3>
        <button type="button" className="filter-panel__close" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
          <X size={18} />
        </button>
      </div>

      <div className="filter-group">
        <label htmlFor="filter-location">Location</label>
        <input id="filter-location" type="text" value={filters.location} onChange={(event) => update('location', event.target.value)} placeholder="City, address or area" />
      </div>

      <div className="filter-group">
        <label htmlFor="filter-listing">Listing type</label>
        <select id="filter-listing" value={filters.listingType} onChange={(event) => update('listingType', event.target.value)}>
          <option value="all">Buy and rent</option>
          <option value="buy">For sale</option>
          <option value="rent">For rent</option>
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="filter-category">Property category</label>
        <select id="filter-category" value={filters.category} onChange={(event) => update('category', event.target.value)}>
          <option value="">All categories</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </div>

      <div className="filter-group">
        <label>Price range (USD)</label>
        <div className="filter-group__row">
          <input type="number" min="0" placeholder="Min" value={filters.minPrice} onChange={(event) => update('minPrice', event.target.value)} aria-label="Minimum price" />
          <input type="number" min="0" placeholder="Max" value={filters.maxPrice} onChange={(event) => update('maxPrice', event.target.value)} aria-label="Maximum price" />
        </div>
      </div>

      <div className="filter-group__row">
        <div className="filter-group">
          <label htmlFor="filter-bedrooms">Bedrooms</label>
          <select id="filter-bedrooms" value={filters.bedrooms} onChange={(event) => update('bedrooms', event.target.value)}>
            <option value="0">Any</option><option value="1">1+</option><option value="2">2+</option>
            <option value="3">3+</option><option value="4">4+</option><option value="5">5+</option>
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="filter-bathrooms">Bathrooms</label>
          <select id="filter-bathrooms" value={filters.bathrooms} onChange={(event) => update('bathrooms', event.target.value)}>
            <option value="0">Any</option><option value="1">1+</option><option value="2">2+</option>
            <option value="3">3+</option><option value="4">4+</option><option value="5">5+</option>
          </select>
        </div>
      </div>

      <div className="filter-group">
        <label htmlFor="filter-size">Minimum size (sqft)</label>
        <input id="filter-size" type="number" min="0" value={filters.minSize} onChange={(event) => update('minSize', event.target.value)} placeholder="Any size" />
      </div>

      <div className="filter-group">
        <label>Amenities</label>
        <div className="amenity-checks">
          {amenityOptions.map((amenity) => (
            <label key={amenity} className="amenity-check">
              <input type="checkbox" checked={filters.amenities.includes(amenity)} onChange={() => toggleAmenity(amenity)} />
              <span className="amenity-check__box"><Check size={12} /></span>
              {amenity}
            </label>
          ))}
        </div>
      </div>

      <label className="switch-row">
        <input type="checkbox" checked={filters.verifiedOnly} onChange={(event) => update('verifiedOnly', event.target.checked)} />
        <span className="switch-row__track" />
        <span>Verified listings only</span>
      </label>
      <p className="filter-panel__hint">All seed listings are marked unverified until an administrator reviews a real-world property.</p>

      <div className="filter-panel__actions">
        <button type="button" className="btn btn--gold" onClick={applyFilters}>Apply Filters</button>
        <button type="button" className="btn btn--text" onClick={resetFilters}>Reset</button>
      </div>
    </div>
  )

  return (
    <div className="properties-page">
      <section className="page-hero page-hero--properties">
        <div className="container">
          <span className="eyebrow eyebrow--light">Property Discovery</span>
          <h1>Find a Place That Feels Like Yours.</h1>
          <p>Search the collection with precise filters for location, price, space and the details that matter to you.</p>
        </div>
      </section>

      <div className="container properties-layout">
        <aside className="filter-panel">{filterPanel}</aside>

        <div className="properties-main">
          <div className="properties-toolbar">
            <div className="properties-toolbar__left">
              <button type="button" className="btn btn--outline-dark filter-toggle" onClick={() => setFiltersOpen(true)}>
                <Filter size={16} /> Filters
                {hasActiveFilters && <span className="filter-toggle__dot" />}
              </button>
              <Link to="/map" className="btn btn--outline-dark"><MapIcon size={16} /> Map View</Link>
            </div>
            <p className="properties-count"><strong>{loading ? '…' : filtered.length}</strong> {filtered.length === 1 ? 'property' : 'properties'} found</p>
            <label className="sort-select">
              <ArrowUpDown size={15} />
              <span>Sort:</span>
              <select value={filters.sort} onChange={(event) => applyAndUpdate('sort', event.target.value)}>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </label>
          </div>

          {apiError && <div className="api-notice" role="status">{apiError}</div>}

          {hasActiveFilters && (
            <div className="active-filters">
              {filters.location && <span>"{filters.location}" <button type="button" onClick={() => applyAndUpdate('location', '')}><X size={12} /></button></span>}
              {filters.listingType !== 'all' && <span>{filters.listingType === 'buy' ? 'Buy' : 'Rent'} <button type="button" onClick={() => applyAndUpdate('listingType', 'all')}><X size={12} /></button></span>}
              {filters.category && <span>{categories.find((c) => c.id === filters.category)?.name} <button type="button" onClick={() => applyAndUpdate('category', '')}><X size={12} /></button></span>}
              {filters.amenities.map((amenity) => (
                <span key={amenity}>{amenity} <button type="button" onClick={() => applyAndUpdate('amenities', filters.amenities.filter((item) => item !== amenity))}><X size={12} /></button></span>
              ))}
              <button type="button" className="active-filters__clear" onClick={resetFilters}>Clear all</button>
            </div>
          )}

          {loading ? (
            <div className="loading-grid">
              {Array.from({ length: 4 }).map((_, index) => <div key={index} className="skeleton-card" />)}
            </div>
          ) : filtered.length ? (
            <>
              <div className="property-grid">
                {filtered.slice(0, visibleCount).map((property, index) => (
                  <PropertyCard key={property.id} property={property} index={index} />
                ))}
              </div>
              {visibleCount < filtered.length && (
                <div className="load-more">
                  <button type="button" className="btn btn--outline-dark" onClick={() => setVisibleCount((count) => count + 6)}>Load More Properties</button>
                  <span>Showing {Math.min(visibleCount, filtered.length)} of {filtered.length}</span>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title={filters.verifiedOnly ? 'No verified demo listings yet' : 'No properties match your search'}
              message={filters.verifiedOnly ? 'Every seed listing is intentionally marked unverified. Turn off that filter to browse the collection.' : 'Try widening your price range or removing a filter to see more properties.'}
              actionLabel={filters.verifiedOnly ? 'Show demo listings' : 'Reset all filters'}
              onAction={resetFilters}
            />
          )}
        </div>
      </div>

      {filtersOpen && (
        <div className="filter-drawer" role="dialog" aria-modal="true" aria-label="Property filters">
          <button type="button" className="filter-drawer__backdrop" onClick={() => setFiltersOpen(false)} aria-label="Close filters" />
          <div className="filter-drawer__panel">{filterPanel}</div>
        </div>
      )}
    </div>
  )
}

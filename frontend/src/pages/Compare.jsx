import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Trash2, X } from 'lucide-react'
import EmptyState from '../components/EmptyState'
import { getPropertyById } from '../data/seed'
import { useComparison } from '../context/ComparisonContext'
import { api, isNetworkError } from '../services/api'
import { formatListingPrice, formatNumber } from '../utils/format'
import { normaliseProperty } from '../utils/normaliseProperty'

const rows = [
  { label: 'Price', render: (property) => formatListingPrice(property) },
  { label: 'Location', render: (property) => `${property.city}, ${property.country}` },
  { label: 'Property type', render: (property) => property.propertyType },
  { label: 'Bedrooms', render: (property) => property.bedrooms || '—' },
  { label: 'Bathrooms', render: (property) => property.bathrooms || '—' },
  { label: 'Size', render: (property) => `${formatNumber(property.size)} sqft` },
  { label: 'Listing', render: (property) => (property.listingType === 'buy' ? 'For sale' : 'For rent') },
  { label: 'Amenities', render: (property) => property.amenities.join(' · ') },
  { label: 'Features', render: (property) => property.features.join(' · ') },
]

/** API rows are real listings; only seed rows are labelled as demo. */
function fromApi(raw) {
  const record = raw?.property || raw
  return record ? normaliseProperty({ ...record, demo: Boolean(record.demo) }) : null
}

export default function Compare() {
  const { comparison, removeFromComparison, clearComparison, maxItems } = useComparison()
  const [selected, setSelected] = useState(() =>
    comparison.map((id) => normaliseProperty(getPropertyById(id))).filter(Boolean),
  )
  const [loading, setLoading] = useState(comparison.length > 0)
  const [notice, setNotice] = useState('')
  const comparisonKey = comparison.join(',')

  // Start from seed rows so the table is never blank while API requests run.
  useEffect(() => {
    let active = true
    const ids = comparisonKey ? comparisonKey.split(',') : []

    if (!ids.length) {
      setSelected([])
      setLoading(false)
      setNotice('')
      return undefined
    }

    setLoading(true)
    setNotice('')
    let networkFailed = false
    let otherFailed = false

    Promise.all(
      ids.map(async (id) => {
        try {
          const resolved = fromApi(await api.properties.get(id))
          if (!resolved) throw new Error('Property unavailable')
          return resolved
        } catch (error) {
          if (isNetworkError(error)) networkFailed = true
          else otherFailed = true
          return normaliseProperty(getPropertyById(id))
        }
      }),
    )
      .then((results) => {
        if (!active) return
        setSelected(results.filter(Boolean))
        if (networkFailed) setNotice('API unavailable — showing development demo listings.')
        else if (otherFailed) setNotice('Some properties could not be loaded from the API — showing demo details where available.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [comparisonKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep one column per selected ID, even if a record could not be resolved.
  const columns = comparison.map((id) =>
    selected.find((property) => String(property.id) === String(id)) ||
    normaliseProperty({ id, title: 'Property unavailable' }),
  )

  if (!comparison.length) {
    return (
      <div className="container container--padded compare-empty">
        <EmptyState
          title="Your comparison is empty"
          message={`Select up to ${maxItems} properties using the Compare button to see them side by side.`}
          actionLabel="Explore properties"
          actionTo="/properties"
        />
      </div>
    )
  }

  return (
    <div className="compare-page">
      <div className="container container--padded">
        <div className="compare-header">
          <div>
            <span className="eyebrow">Side by Side</span>
            <h1>Compare Properties</h1>
            <p>{columns.length} of {maxItems} properties selected.</p>
            {notice.includes('demo') && <span className="badge badge--gold">Demo data</span>}
          </div>
          <button type="button" className="btn btn--outline-dark" onClick={clearComparison}><Trash2 size={16} /> Clear All</button>
        </div>

        {loading && <p className="api-notice" role="status">Loading property details…</p>}
        {notice && <p className="api-notice" role="status">{notice}</p>}

        <div className="compare-table" role="table" aria-label="Property comparison" style={{ '--cols': columns.length }}>
          <div className="compare-table__row compare-table__row--head" role="row">
            <div className="compare-table__label" role="columnheader">Property</div>
            {columns.map((property) => (
              <div key={property.id} className="compare-card" role="columnheader">
                <button type="button" className="compare-card__remove" onClick={() => removeFromComparison(property.id)} aria-label={`Remove ${property.title}`}><X size={16} /></button>
                <img src={property.images[0]} alt={property.title} />
                <Link to={`/properties/${property.id}`}>{property.title}</Link>
              </div>
            ))}
          </div>
          {rows.map((row) => (
            <div key={row.label} className="compare-table__row" role="row">
              <div className="compare-table__label" role="rowheader">{row.label}</div>
              {columns.map((property) => (
                <div key={property.id} className="compare-table__cell" role="cell">{row.render(property)}</div>
              ))}
            </div>
          ))}
        </div>

        <div className="compare-footer">
          <p>Ready to take the next step?</p>
          <Link to="/properties" className="btn btn--gold">Continue Exploring <ArrowRight size={17} /></Link>
        </div>
      </div>
    </div>
  )
}

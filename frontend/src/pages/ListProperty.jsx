import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ImagePlus, Info, ShieldCheck } from 'lucide-react'
import { amenityOptions, categories } from '../data/seed'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, getAuthToken, isNetworkError } from '../services/api'
import { formatListingPrice } from '../utils/format'
import { normaliseProperty } from '../utils/normaliseProperty'

const initialForm = {
  title: '', description: '', price: '', location: '', category: '', listingType: 'buy',
  bedrooms: '', bathrooms: '', size: '', amenities: [], images: '', panoramas: '',
  agentName: '', agentEmail: '',
}

const STORAGE_KEY = 'estatiq:demo-submissions'

function splitUrls(value) {
  return value.split('\n').map((line) => line.trim()).filter(Boolean)
}

function splitLocation(value) {
  const parts = value.split(',').map((part) => part.trim()).filter(Boolean)
  return {
    address: value.trim(),
    city: parts[0] || value.trim(),
    country: parts.length > 1 ? parts[parts.length - 1] : '',
  }
}

/** The API returns a serialised property; normalise it without calling it demo. */
function fromApi(raw) {
  const record = raw?.property || raw
  if (!record) return null
  return normaliseProperty({ ...record, demo: Boolean(record.demo) })
}

export default function ListProperty() {
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [fallbackNotice, setFallbackNotice] = useState('')
  const { user } = useAuth()
  const { showToast } = useToast()

  const role = String(user?.role || '').toLowerCase()
  const canUseApi = (role === 'agent' || role === 'admin') && Boolean(getAuthToken())

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setError('')
  }

  const toggleAmenity = (amenity) => {
    setForm((current) => ({
      ...current,
      amenities: current.amenities.includes(amenity)
        ? current.amenities.filter((item) => item !== amenity)
        : [...current.amenities, amenity],
    }))
  }

  const buildPayload = (images, panoramas) => {
    const { address, city, country } = splitLocation(form.location)
    const agent = { name: form.agentName.trim(), email: form.agentEmail.trim() }
    return {
      title: form.title.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      currency: 'USD',
      listingType: form.listingType,
      listing_type: form.listingType,
      category: form.category,
      propertyType: categories.find((category) => category.id === form.category)?.name || '',
      address,
      city,
      country,
      location: address,
      bedrooms: Number(form.bedrooms) || 0,
      bathrooms: Number(form.bathrooms) || 0,
      size: Number(form.size) || 0,
      size_sqft: Number(form.size) || 0,
      amenities: form.amenities,
      features: [],
      images,
      panoramas,
      agentName: agent.name,
      agentEmail: agent.email,
      agent,
      ...(user?.agentId ? { agentId: user.agentId } : {}),
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    const required = ['title', 'description', 'price', 'location', 'category', 'agentName', 'agentEmail']
    if (required.some((field) => !form[field].toString().trim())) {
      return setError('Please complete all required fields before submitting.')
    }
    if (Number(form.price) <= 0) return setError('Price must be greater than zero.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.agentEmail)) return setError('Please enter a valid agent email address.')

    const images = splitUrls(form.images)
    if (!images.length) return setError('Please provide at least one image URL.')

    const panoramas = splitUrls(form.panoramas)
    setError('')
    setFallbackNotice('')
    setSubmitting(true)

    try {
      if (canUseApi) {
        try {
          const data = await api.properties.create(buildPayload(images, panoramas))
          const created = fromApi(data)
          if (!created) throw new Error('The API did not return the created listing.')
          setSubmitted({
            ...created,
            id: created.id,
            status: created.status || 'pending_approval',
            submittedAt: created.createdAt || new Date().toISOString(),
            source: 'api',
          })
          setForm(initialForm)
          showToast('Listing submitted for administrator approval.')
          window.scrollTo({ top: 0, behavior: 'smooth' })
          return
        } catch (error) {
          if (!isNetworkError(error)) {
            setError(error.message || 'Unable to submit the listing. Please try again.')
            return
          }
          setFallbackNotice('API unavailable — saved locally for administrator review.')
        }
      } else {
        setFallbackNotice('Demo submission — saved on this device only.')
      }

      const submission = {
        ...form,
        id: `sub-${Date.now()}`,
        price: Number(form.price),
        bedrooms: Number(form.bedrooms) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        size: Number(form.size) || 0,
        images,
        panoramas,
        status: 'pending_approval',
        submittedAt: new Date().toISOString(),
        source: 'demo',
      }

      try {
        const existing = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...existing, submission]))
      } catch {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify([submission]))
      }

      setSubmitted(submission)
      setForm(initialForm)
      showToast('Submission saved locally for administrator review.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="list-page">
      <section className="page-hero page-hero--list">
        <div className="container">
          <span className="eyebrow eyebrow--light">For Property Owners &amp; Agents</span>
          <h1>Present Your Property Exceptionally.</h1>
          <p>
            Submit a listing to the ESTATIQ collection. Every submission is reviewed by an
            administrator before it becomes publicly visible.
          </p>
        </div>
      </section>

      <div className="container container--padded list-layout">
        <div className="list-form-card">
          {submitted && (
            <div className="success-panel" role="status">
              <ShieldCheck size={26} />
              <h2>Submission received</h2>
              <p>
                Your listing <strong>{submitted.title}</strong> was saved with reference{' '}
                <strong>{submitted.id}</strong> and is marked{' '}
                <strong>{String(submitted.status || 'pending_approval').replace(/_/g, ' ')}</strong>.
              </p>
              <p>
                {formatListingPrice(submitted)}
                {submitted.city ? ` · ${submitted.city}${submitted.country ? `, ${submitted.country}` : ''}` : ''}
              </p>
              <p>
                <span className="badge badge--gold">
                  {submitted.source === 'api' ? 'API submission' : 'Demo submission'}
                </span>
              </p>
              {fallbackNotice && <p>{fallbackNotice}</p>}
              <button type="button" className="btn btn--text" onClick={() => { setSubmitted(null); setFallbackNotice('') }}>Submit another property</button>
            </div>
          )}

          <div className="list-form-head">
            <span className="eyebrow">Property Details</span>
            <h2>List your property</h2>
            <p>Fields marked * are required. URLs should be direct links to hosted images.</p>
            <p>
              {canUseApi
                ? 'Signed in as an agent or administrator — your listing will go through the ESTATIQ API.'
                : 'Local demo mode — your submission is stored on this device for administrator review.'}
            </p>
            <span className="badge badge--gold">{canUseApi ? 'Agent submission' : 'Demo submission'}</span>
          </div>

          <form onSubmit={submit} noValidate>
            <div className="form-grid">
              <label className="form-field form-field--full">
                <span>Property title *</span>
                <input type="text" value={form.title} onChange={update('title')} placeholder="e.g. The Azure Residence" />
              </label>
              <label className="form-field form-field--full">
                <span>Description *</span>
                <textarea rows="5" value={form.description} onChange={update('description')} placeholder="Describe the property, its setting and what makes it special." />
              </label>
              <label className="form-field">
                <span>Price (USD) *</span>
                <input type="number" min="1" value={form.price} onChange={update('price')} placeholder="450000" />
              </label>
              <label className="form-field">
                <span>Location *</span>
                <input type="text" value={form.location} onChange={update('location')} placeholder="City, area or address" />
              </label>
              <label className="form-field">
                <span>Property category *</span>
                <select value={form.category} onChange={update('category')}>
                  <option value="">Select a category</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
              <label className="form-field">
                <span>Listing type *</span>
                <select value={form.listingType} onChange={update('listingType')}>
                  <option value="buy">For sale</option>
                  <option value="rent">For rent</option>
                </select>
              </label>
              <label className="form-field">
                <span>Bedrooms</span>
                <input type="number" min="0" value={form.bedrooms} onChange={update('bedrooms')} placeholder="3" />
              </label>
              <label className="form-field">
                <span>Bathrooms</span>
                <input type="number" min="0" value={form.bathrooms} onChange={update('bathrooms')} placeholder="2" />
              </label>
              <label className="form-field">
                <span>Size (sqft)</span>
                <input type="number" min="0" value={form.size} onChange={update('size')} placeholder="2400" />
              </label>
            </div>

            <div className="list-form-section">
              <h3>Amenities</h3>
              <div className="amenity-checks amenity-checks--grid">
                {amenityOptions.map((amenity) => (
                  <label key={amenity} className="amenity-check">
                    <input type="checkbox" checked={form.amenities.includes(amenity)} onChange={() => toggleAmenity(amenity)} />
                    <span className="amenity-check__box"><Check size={12} /></span>
                    {amenity}
                  </label>
                ))}
              </div>
            </div>

            <div className="list-form-section">
              <h3><ImagePlus size={17} /> Images</h3>
              <label className="form-field">
                <span>Property image URLs * <small>(one per line)</small></span>
                <textarea rows="4" value={form.images} onChange={update('images')} placeholder={'https://example.com/photo-1.jpg\nhttps://example.com/photo-2.jpg'} />
              </label>
              <label className="form-field">
                <span>360° panorama URLs <small>(optional, one per line)</small></span>
                <textarea rows="3" value={form.panoramas} onChange={update('panoramas')} placeholder="Only add true equirectangular 360° images here." />
              </label>
              <p className="field-hint"><Info size={14} /> Ordinary photographs must be added as images, not panoramas.</p>
            </div>

            <div className="list-form-section">
              <h3>Agent information</h3>
              <div className="form-grid">
                <label className="form-field">
                  <span>Agent name *</span>
                  <input type="text" value={form.agentName} onChange={update('agentName')} placeholder="Full name" />
                </label>
                <label className="form-field">
                  <span>Agent email *</span>
                  <input type="email" value={form.agentEmail} onChange={update('agentEmail')} placeholder="agent@example.com" />
                </label>
              </div>
            </div>

            {error && <p className="form-alert" role="alert">{error}</p>}
            <button type="submit" className="btn btn--gold btn--lg" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit Property for Approval'}
            </button>
          </form>
        </div>

        <aside className="list-aside">
          <div className="list-aside__card">
            <span className="eyebrow">How it works</span>
            <ol>
              <li><strong>Submit</strong><span>Share the details and imagery of your property.</span></li>
              <li><strong>Review</strong><span>An administrator checks accuracy and completeness.</span></li>
              <li><strong>Publish</strong><span>Approved listings join the public collection.</span></li>
            </ol>
          </div>
          <div className="list-aside__card list-aside__card--dark">
            <ShieldCheck size={24} />
            <h3>No false verification</h3>
            <p>A listing is only marked verified after a real-world review. Demo submissions are never presented as verified.</p>
            <Link to="/properties" className="text-link text-link--light">Browse demo listings</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}

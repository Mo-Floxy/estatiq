import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, Bath, BedDouble, CalendarDays, Check, ChevronLeft, ChevronRight,
  Compass, Expand, Heart, Mail, MapPin, Maximize2, Phone, Ruler, Share2, ShieldCheck, X,
} from 'lucide-react'
import PropertyCard from '../components/PropertyCard'
import EmptyState from '../components/EmptyState'
import VirtualTourViewer from '../components/VirtualTourViewer'
import { getAgentById, getPropertyById, properties as seedProperties } from '../data/seed'
import { useFavorites } from '../context/FavoritesContext'
import { useComparison } from '../context/ComparisonContext'
import { useToast } from '../context/ToastContext'
import { api, isNetworkError } from '../services/api'
import { formatListingPrice, formatNumber } from '../utils/format'
import { normaliseAgent, normaliseProperty, normalisePropertyList } from '../utils/normaliseProperty'

function todayString() {
  return new Date().toISOString().slice(0, 10)
}

export default function PropertyDetails() {
  const { id } = useParams()
  const [property, setProperty] = useState(() => normaliseProperty(getPropertyById(id)))
  const [loading, setLoading] = useState(true)
  const [activeImage, setActiveImage] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' })
  const [contactError, setContactError] = useState('')
  const [viewingForm, setViewingForm] = useState({ name: '', email: '', date: '', time: '' })
  const [viewingError, setViewingError] = useState('')
  const lightboxRef = useRef(null)
  const { isFavorite, toggleFavorite } = useFavorites()
  const { toggleComparison, isCompared } = useComparison()
  const { showToast } = useToast()

  useEffect(() => {
    let active = true
    setLoading(true)
    setActiveImage(0)
    setLightboxOpen(false)

    api.properties
      .get(id)
      .then((data) => {
        if (!active) return
        setProperty(normaliseProperty(data?.property || data))
      })
      .catch((error) => {
        if (!active) return
        if (isNetworkError(error)) {
          setProperty(normaliseProperty(getPropertyById(id)))
        } else if (error.status === 404) {
          setProperty(null)
        } else {
          setProperty(normaliseProperty(getPropertyById(id)))
          showToast(error.message, 'info')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!lightboxOpen || !property?.images?.length) return undefined
    const count = property.images.length
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setLightboxOpen(false)
      if (event.key === 'ArrowRight') setActiveImage((index) => (index + 1) % count)
      if (event.key === 'ArrowLeft') setActiveImage((index) => (index - 1 + count) % count)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxOpen, property])

  const similar = useMemo(() => {
    if (!property) return []
    if (property.similar?.length) return normalisePropertyList(property.similar)
    return seedProperties
      .filter((item) => item.id !== property.id && (item.category === property.category || item.city === property.city))
      .slice(0, 3)
      .map((item) => normaliseProperty(item))
  }, [property])

  if (loading && !property) {
    return (
      <div className="container container--padded">
        <div className="detail-loading"><span className="route-loading__spinner" /><p>Loading property…</p></div>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="container container--padded">
        <EmptyState
          title="Property not found"
          message="This listing may have been removed or the link may be incorrect."
          actionLabel="Browse all properties"
          actionTo="/properties"
        />
      </div>
    )
  }

  const agent = normaliseAgent(property.agent) || getAgentById(property.agentId)
  const saved = isFavorite(property.id)
  const compared = isCompared(property.id)

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: property.title, url })
      else {
        await navigator.clipboard.writeText(url)
        showToast('Property link copied to clipboard.')
      }
    } catch (error) {
      if (error.name !== 'AbortError') showToast('Unable to share right now.', 'info')
    }
  }

  const handleFavorite = () => {
    toggleFavorite(property.id)
    showToast(saved ? 'Removed from saved properties.' : 'Saved to your favorites.')
  }

  const handleCompare = () => {
    const result = toggleComparison(property.id)
    if (result === 'limit') showToast('You can compare up to three properties.', 'info')
    else showToast(result === 'added' ? 'Added to comparison.' : 'Removed from comparison.')
  }

  const persistLocally = (key, record) => {
    try {
      const existing = JSON.parse(window.localStorage.getItem(key) || '[]')
      window.localStorage.setItem(key, JSON.stringify([...existing, record]))
    } catch {
      window.localStorage.setItem(key, JSON.stringify([record]))
    }
  }

  const submitContact = async (event) => {
    event.preventDefault()
    if (!contactForm.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email) || !contactForm.message.trim()) {
      setContactError('Please complete your name, a valid email and a message.')
      return
    }
    const payload = {
      propertyId: property.id,
      agentId: property.agentId,
      name: contactForm.name.trim(),
      email: contactForm.email.trim(),
      message: contactForm.message.trim(),
    }
    try {
      await api.inquiries.create(payload)
      showToast('Your inquiry has been sent to the agent.')
    } catch (error) {
      if (isNetworkError(error)) {
        persistLocally('estatiq:demo-inquiries', {
          ...payload, id: `inq-${Date.now()}`, subject: property.title, status: 'pending', createdAt: new Date().toISOString(),
        })
        showToast('Inquiry saved locally. API submission will sync when the backend is available.')
      } else {
        setContactError(error.message)
        return
      }
    }
    setContactError('')
    setContactForm({ name: '', email: '', message: '' })
  }

  const submitViewing = async (event) => {
    event.preventDefault()
    if (!viewingForm.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(viewingForm.email) || !viewingForm.date || !viewingForm.time) {
      setViewingError('Please provide your name, a valid email, date and time.')
      return
    }
    const payload = {
      propertyId: property.id,
      name: viewingForm.name.trim(),
      email: viewingForm.email.trim(),
      date: viewingForm.date,
      time: viewingForm.time,
    }
    try {
      await api.appointments.create(payload)
      showToast('Viewing request submitted successfully.')
    } catch (error) {
      if (isNetworkError(error)) {
        persistLocally('estatiq:demo-viewings', {
          ...payload, id: `apt-${Date.now()}`, status: 'pending', createdAt: new Date().toISOString(),
        })
        showToast('Viewing saved locally. API submission will sync when the backend is available.')
      } else {
        setViewingError(error.message)
        return
      }
    }
    setViewingError('')
    setViewingForm({ name: '', email: '', date: '', time: '' })
  }

  const openFullscreen = () => {
    if (lightboxRef.current?.requestFullscreen) lightboxRef.current.requestFullscreen().catch(() => {})
  }

  const stats = [
    { icon: BedDouble, label: 'Bedrooms', value: property.bedrooms || '—' },
    { icon: Bath, label: 'Bathrooms', value: property.bathrooms || '—' },
    { icon: Ruler, label: 'Interior', value: `${formatNumber(property.size)} sqft` },
    { icon: Compass, label: 'Type', value: property.propertyType },
  ]

  return (
    <div className="property-detail">
      <div className="container container--padded">
        <Link to="/properties" className="back-link"><ArrowLeft size={16} /> Back to properties</Link>

        <div className="property-detail__header">
          <div>
            <div className="property-detail__badges">
              <span className="badge badge--outline">{property.demo ? 'Demo listing' : 'Listing'}</span>
              {property.featured && <span className="badge badge--gold">Featured</span>}
              {property.verified && <span className="badge badge--gold">Verified</span>}
            </div>
            <h1>{property.title}</h1>
            <p className="property-detail__address"><MapPin size={16} /> {property.address}</p>
          </div>
          <div className="property-detail__price-block">
            <span>{property.listingType === 'buy' ? 'Asking price' : 'Monthly rent'}</span>
            <strong>{formatListingPrice(property)}</strong>
          </div>
        </div>

        <div className="property-detail__actions">
          <button type="button" className={`btn ${saved ? 'btn--gold' : 'btn--outline-dark'}`} onClick={handleFavorite}>
            <Heart size={16} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save to Favorites'}
          </button>
          <button type="button" className="btn btn--outline-dark" onClick={share}><Share2 size={16} /> Share Property</button>
          <button type="button" className={`btn ${compared ? 'btn--gold' : 'btn--outline-dark'}`} onClick={handleCompare}>
            <Maximize2 size={16} /> {compared ? 'Added to Compare' : 'Compare Property'}
          </button>
          <a href="#contact-agent" className="btn btn--outline-dark"><Mail size={16} /> Contact Agent</a>
          <a href="#schedule-viewing" className="btn btn--dark"><CalendarDays size={16} /> Schedule a Viewing</a>
        </div>

        <div className="gallery">
          <div className="gallery__main" onClick={() => setLightboxOpen(true)} role="button" tabIndex={0}
            onKeyDown={(event) => { if (event.key === 'Enter') setLightboxOpen(true) }} aria-label="Open fullscreen gallery"
          >
            <img src={property.images[activeImage]} alt={`${property.title} view ${activeImage + 1}`} />
            <span className="gallery__counter">{activeImage + 1} / {property.images.length}</span>
            <span className="gallery__expand"><Expand size={16} /> View fullscreen</span>
          </div>
          <div className="gallery__thumbs">
            {property.images.map((image, index) => (
              <button type="button" key={`${image}-${index}`} className={index === activeImage ? 'is-active' : ''} onClick={() => setActiveImage(index)} aria-label={`View image ${index + 1}`}>
                <img src={image} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </div>

        <div className="property-detail__grid">
          <div className="property-detail__main">
            <section className="detail-section">
              <h2>About this property</h2>
              <p>{property.description}</p>
              {property.demo && (
                <p className="detail-note"><ShieldCheck size={15} /> This is a sample demo listing. It is not a verified real-world property.</p>
              )}
            </section>

            <section className="detail-section">
              <h2>Property overview</h2>
              <div className="stat-grid">
                {stats.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="stat-card"><Icon size={19} /><span>{label}</span><strong>{value}</strong></div>
                ))}
              </div>
            </section>

            <section className="detail-section">
              <h2>Amenities</h2>
              {property.amenities.length ? (
                <ul className="chip-list">{property.amenities.map((amenity) => <li key={amenity}><Check size={14} /> {amenity}</li>)}</ul>
              ) : <p className="muted-text">No amenities listed.</p>}
            </section>

            <section className="detail-section">
              <h2>Features</h2>
              {property.features.length ? (
                <ul className="feature-list">{property.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
              ) : <p className="muted-text">No additional features listed.</p>}
            </section>

            <section className="detail-section">
              <h2>Location</h2>
              <p>{property.address}. A {property.city} address with convenient access to the area's key amenities and transport links.</p>
              <div className="location-tags">
                <span><MapPin size={14} /> {property.city}</span>
                <span>{property.country}</span>
                {property.latitude && property.longitude ? <span>{property.latitude.toFixed(4)}, {property.longitude.toFixed(4)}</span> : null}
                <Link to="/map">View on map</Link>
              </div>
            </section>

            <section className="detail-section virtual-tour">
              <div className="virtual-tour__head">
                <div><span className="eyebrow">Immersive Experience</span><h2>Virtual Property Tour</h2></div>
                <button type="button" className="btn btn--outline-dark" onClick={() => setLightboxOpen(true)}><Expand size={16} /> Explore Gallery</button>
              </div>
              <VirtualTourViewer panoramas={property.panoramas} title={property.title} />
            </section>
          </div>

          <aside className="property-detail__aside">
            {agent && (
              <div className="agent-panel" id="contact-agent">
                {agent.image && <img src={agent.image} alt={agent.name} />}
                <span className="agent-panel__role">{agent.role}</span>
                <h3>{agent.name}</h3>
                <p>{agent.experience ? `${agent.experience} years of experience` : 'Property advisor'}{agent.location ? ` · ${agent.location}` : ''}</p>
                <div className="agent-panel__contact">
                  {agent.email && <a href={`mailto:${agent.email}`}><Mail size={15} /> {agent.email}</a>}
                  {agent.phone && <a href={`tel:${agent.phone.replace(/\s/g, '')}`}><Phone size={15} /> {agent.phone}</a>}
                </div>
                <form onSubmit={submitContact} noValidate>
                  <h4>Send an inquiry</h4>
                  <input type="text" placeholder="Your name" value={contactForm.name} onChange={(event) => setContactForm({ ...contactForm, name: event.target.value })} aria-label="Your name" />
                  <input type="email" placeholder="Email address" value={contactForm.email} onChange={(event) => setContactForm({ ...contactForm, email: event.target.value })} aria-label="Email address" />
                  <textarea placeholder="I'm interested in this property..." rows="4" value={contactForm.message} onChange={(event) => setContactForm({ ...contactForm, message: event.target.value })} aria-label="Message" />
                  {contactError && <p className="field-error" role="alert">{contactError}</p>}
                  <button type="submit" className="btn btn--gold btn--block">Send Inquiry</button>
                </form>
              </div>
            )}

            <div className="viewing-panel" id="schedule-viewing">
              <h3>Schedule a Viewing</h3>
              <p>Choose a preferred time and our team will be in touch.</p>
              <form onSubmit={submitViewing} noValidate>
                <input type="text" placeholder="Your name" value={viewingForm.name} onChange={(event) => setViewingForm({ ...viewingForm, name: event.target.value })} aria-label="Your name for viewing" />
                <input type="email" placeholder="Email address" value={viewingForm.email} onChange={(event) => setViewingForm({ ...viewingForm, email: event.target.value })} aria-label="Email address for viewing" />
                <div className="viewing-panel__row">
                  <input type="date" min={todayString()} value={viewingForm.date} onChange={(event) => setViewingForm({ ...viewingForm, date: event.target.value })} aria-label="Viewing date" />
                  <input type="time" value={viewingForm.time} onChange={(event) => setViewingForm({ ...viewingForm, time: event.target.value })} aria-label="Viewing time" />
                </div>
                {viewingError && <p className="field-error" role="alert">{viewingError}</p>}
                <button type="submit" className="btn btn--outline-dark btn--block">Request Viewing</button>
              </form>
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="similar-properties">
            <div className="section-heading">
              <div><span className="eyebrow">Keep Exploring</span><h2>Similar Properties</h2></div>
              <Link to="/properties" className="text-link">View All <ChevronRight size={16} /></Link>
            </div>
            <div className="property-grid">{similar.map((item, index) => <PropertyCard key={item.id} property={item} index={index} />)}</div>
          </section>
        )}
      </div>

      {lightboxOpen && (
        <div className="lightbox" ref={lightboxRef} role="dialog" aria-modal="true" aria-label="Property image gallery">
          <div className="lightbox__bar">
            <span>{activeImage + 1} / {property.images.length}</span>
            <div>
              <button type="button" onClick={openFullscreen} aria-label="Enter fullscreen"><Expand size={18} /></button>
              <button type="button" onClick={() => setLightboxOpen(false)} aria-label="Close gallery"><X size={20} /></button>
            </div>
          </div>
          <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => setActiveImage((index) => (index - 1 + property.images.length) % property.images.length)} aria-label="Previous image"><ChevronLeft size={30} /></button>
          <img src={property.images[activeImage]} alt={`${property.title} fullscreen view`} />
          <button type="button" className="lightbox__nav lightbox__nav--next" onClick={() => setActiveImage((index) => (index + 1) % property.images.length)} aria-label="Next image"><ChevronRight size={30} /></button>
          <div className="lightbox__thumbs">
            {property.images.map((image, index) => (
              <button type="button" key={`${image}-${index}`} className={index === activeImage ? 'is-active' : ''} onClick={() => setActiveImage(index)} aria-label={`Go to image ${index + 1}`}>
                <img src={image} alt="" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CalendarDays, FileText, Heart, LayoutDashboard, Settings, Trash2 } from 'lucide-react'
import { properties as seedProperties } from '../data/seed'
import { api, getAuthToken, isNetworkError } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { useComparison } from '../context/ComparisonContext'
import { useToast } from '../context/ToastContext'
import { formatListingPrice } from '../utils/format'
import { normaliseProperty, normalisePropertyList } from '../utils/normaliseProperty'
import EmptyState from '../components/EmptyState'

const tabs = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'favorites', label: 'Saved Properties', icon: Heart },
  { id: 'viewings', label: 'Viewings', icon: CalendarDays },
  { id: 'inquiries', label: 'Inquiries', icon: FileText },
  { id: 'profile', label: 'Profile', icon: Settings },
]

function readStored(key) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function extractRows(data, keys) {
  if (Array.isArray(data)) return data
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key]
  }
  return Array.isArray(data?.items) ? data.items : []
}

function normaliseInquiry(raw) {
  if (!raw) return null
  return {
    ...raw,
    id: raw.id ?? raw.inquiry_id,
    subject: raw.subject || raw.propertyTitle || raw.property_title || 'Property inquiry',
    email: raw.email || '',
    message: raw.message || '',
    status: raw.status || 'pending',
    createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
  }
}

function normaliseViewing(raw) {
  if (!raw) return null
  return {
    ...raw,
    id: raw.id ?? raw.appointment_id,
    name: raw.name || raw.user?.name || 'Viewing request',
    date: raw.date || raw.visitDate || '—',
    time: raw.time || raw.visitTime || '—',
    status: raw.status || 'pending',
    propertyTitle: raw.propertyTitle || raw.property_title || '',
    createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
  }
}

/** API rows are real listings; only seed rows are labelled as demo. */
function fromApi(raw) {
  const record = raw?.property || raw
  return record ? normaliseProperty({ ...record, demo: Boolean(record.demo) }) : null
}

function noticeType(message) {
  return message.startsWith('API unavailable') ? 'api-notice' : 'form-alert'
}

function noticeRole(message) {
  return message.startsWith('API unavailable') ? 'status' : 'alert'
}

function seedFavorite(id) {
  return normaliseProperty(seedProperties.find((property) => String(property.id) === String(id)))
}

export default function Dashboard() {
  const location = useLocation()
  const { user, updateProfile, changePassword } = useAuth()
  const { favorites, removeFavorite } = useFavorites()
  const { comparisonCount } = useComparison()
  const { showToast } = useToast()
  const [activeTab, setActiveTab] = useState(() => {
    const hash = window.location.hash.replace('#', '')
    return tabs.some((tab) => tab.id === hash) ? hash : 'overview'
  })
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', phone: user?.phone || '' })
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' })
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const [activity, setActivity] = useState(() => ({
    viewings: readStored('estatiq:demo-viewings').map(normaliseViewing).filter(Boolean),
    inquiries: readStored('estatiq:demo-inquiries').map(normaliseInquiry).filter(Boolean),
  }))
  const [activityLoading, setActivityLoading] = useState(() => ({
    viewings: Boolean(getAuthToken()),
    inquiries: Boolean(getAuthToken()),
  }))
  const [activityError, setActivityError] = useState({ viewings: '', inquiries: '' })
  const [activityDemo, setActivityDemo] = useState(() => ({
    viewings: !getAuthToken(),
    inquiries: !getAuthToken(),
  }))

  const [savedProperties, setSavedProperties] = useState(() =>
    normalisePropertyList(favorites.map((id) => seedProperties.find((property) => String(property.id) === String(id))).filter(Boolean)),
  )
  const [favoritesLoading, setFavoritesLoading] = useState(Boolean(getAuthToken()) && favorites.length > 0)
  const [favoritesError, setFavoritesError] = useState('')
  const [favoritesDemo, setFavoritesDemo] = useState(favorites.length > 0)
  const favoritesKey = favorites.join(',')

  const submissions = readStored('estatiq:demo-submissions')
  const { viewings, inquiries } = activity

  useEffect(() => {
    const hash = location.hash.replace('#', '')
    if (tabs.some((tab) => tab.id === hash)) setActiveTab(hash)
  }, [location.hash])

  useEffect(() => {
    if (user) setProfileForm({ name: user.name || '', phone: user.phone || '' })
  }, [user?.name, user?.phone]) // eslint-disable-line react-hooks/exhaustive-deps

  // Inquiries and viewing appointments come from the API whenever a JWT is present.
  useEffect(() => {
    if (!getAuthToken()) {
      setActivityLoading({ viewings: false, inquiries: false })
      return undefined
    }

    let active = true
    setActivityLoading({ viewings: true, inquiries: true })
    setActivityError({ viewings: '', inquiries: '' })

    const load = (request, key, keys, normalise, label) => {
      request
        .then((data) => {
          if (!active) return
          setActivity((current) => ({
            ...current,
            [key]: extractRows(data, keys).map(normalise).filter(Boolean),
          }))
          setActivityDemo((current) => ({ ...current, [key]: false }))
        })
        .catch((error) => {
          if (!active) return
          setActivityDemo((current) => ({ ...current, [key]: true }))
          setActivityError((current) => ({
            ...current,
            [key]: isNetworkError(error)
              ? `API unavailable — showing locally stored demo ${label}.`
              : `Could not load ${label}: ${error.message}`,
          }))
          if (!isNetworkError(error)) console.warn(`Could not load ${label}:`, error.message)
        })
        .finally(() => {
          if (active) setActivityLoading((current) => ({ ...current, [key]: false }))
        })
    }

    load(api.inquiries.list(), 'inquiries', ['inquiries'], normaliseInquiry, 'inquiries')
    load(api.appointments.list(), 'viewings', ['appointments', 'viewings'], normaliseViewing, 'viewings')

    return () => {
      active = false
    }
  }, [])

  // Saved favourite IDs are synced by FavoritesContext; resolve their full records here.
  useEffect(() => {
    let active = true
    const ids = favoritesKey ? favoritesKey.split(',') : []

    if (!ids.length) {
      setSavedProperties([])
      setFavoritesLoading(false)
      setFavoritesError('')
      setFavoritesDemo(false)
      return undefined
    }

    if (!getAuthToken()) {
      setSavedProperties(normalisePropertyList(ids.map(seedFavorite).filter(Boolean)))
      setFavoritesDemo(true)
      setFavoritesError('')
      setFavoritesLoading(false)
      return undefined
    }

    setFavoritesLoading(true)
    setFavoritesError('')
    let networkFailed = false
    let otherFailed = false
    let missing = false

    Promise.all(
      ids.map(async (id) => {
        try {
          const resolved = fromApi(await api.properties.get(id))
          if (!resolved) throw new Error('Property unavailable')
          return resolved
        } catch (error) {
          if (isNetworkError(error)) networkFailed = true
          else if (error.status === 404 || error.message === 'Property unavailable') missing = true
          else otherFailed = true
          return seedFavorite(id)
        }
      }),
    )
      .then((results) => {
        if (!active) return
        setSavedProperties(results.filter(Boolean))
        setFavoritesDemo(results.some((property) => property?.demo))
        if (otherFailed) {
          setFavoritesError('Some saved properties could not be loaded from the API — showing demo details where available.')
        } else if (networkFailed) {
          setFavoritesError('API unavailable — showing development demo listings.')
        } else if (missing) {
          setFavoritesError('Some saved properties are no longer available — showing demo details where possible.')
        }
      })
      .finally(() => {
        if (active) setFavoritesLoading(false)
      })

    return () => {
      active = false
    }
  }, [favoritesKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const saveProfile = async (event) => {
    event.preventDefault()
    if (!profileForm.name.trim()) return setProfileError('Name cannot be empty.')
    try {
      await updateProfile({ name: profileForm.name.trim(), phone: profileForm.phone.trim() })
      setProfileError('')
      showToast('Profile updated.')
    } catch (error) {
      setProfileError(error.message)
    }
  }

  const savePassword = async (event) => {
    event.preventDefault()
    if (passwordForm.next !== passwordForm.confirm) return setPasswordError('New passwords do not match.')
    try {
      await changePassword(passwordForm.current, passwordForm.next)
      setPasswordForm({ current: '', next: '', confirm: '' })
      setPasswordError('')
      showToast('Password changed successfully.')
    } catch (error) {
      setPasswordError(error.message)
    }
  }

  return (
    <div className="dashboard-page">
      <div className="container container--padded">
        <header className="dashboard-header">
          <div>
            <span className="eyebrow">Your Space</span>
            <h1>Welcome back, {user?.name?.split(' ')[0] || 'explorer'}.</h1>
            <p>Manage your property discovery from one considered dashboard.</p>
          </div>
          {user?.isDemo && <span className="badge badge--gold">Demo account</span>}
        </header>

        <div className="dashboard-layout">
          <aside className="dashboard-nav">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                type="button" key={id}
                className={activeTab === id ? 'is-active' : ''}
                onClick={() => {
                  setActiveTab(id)
                  window.history.replaceState(null, '', `#${id}`)
                }}
              >
                <Icon size={17} /> {label}
                {id === 'favorites' && favorites.length > 0 && <span>{favorites.length}</span>}
              </button>
            ))}
            <Link to="/compare" className="dashboard-nav__link">Compare Properties ({comparisonCount})</Link>
          </aside>

          <div className="dashboard-content">
            {activeTab === 'overview' && (
              <>
                <div className="dashboard-stats">
                  <div><strong>{favoritesLoading ? '…' : savedProperties.length}</strong><span>Saved properties</span></div>
                  <div><strong>{activityLoading.viewings ? '…' : viewings.length}</strong><span>Viewing requests</span></div>
                  <div><strong>{activityLoading.inquiries ? '…' : inquiries.length}</strong><span>Inquiries</span></div>
                  <div><strong>{submissions.length}</strong><span>Your submissions</span></div>
                </div>
                <div className="dashboard-card">
                  <div className="dashboard-card__head">
                    <h2>Recently saved</h2>
                    {favoritesDemo && savedProperties.length > 0 && <span className="badge badge--gold">Demo listings</span>}
                    <button type="button" className="text-link" onClick={() => setActiveTab('favorites')}>View all</button>
                  </div>
                  {favoritesLoading && <p className="api-notice" role="status">Loading saved properties…</p>}
                  {favoritesError && <p className={noticeType(favoritesError)} role={noticeRole(favoritesError)}>{favoritesError}</p>}
                  {!favoritesLoading && (savedProperties.length ? (
                    <div className="dashboard-mini-grid">
                      {savedProperties.slice(0, 3).map((property) => (
                        <Link key={property.id} to={`/properties/${property.id}`} className="dashboard-mini-card">
                          <img src={property.images[0]} alt="" />
                          <span><strong>{property.title}</strong><small>{formatListingPrice(property)}</small></span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      title="No saved properties yet"
                      message="Browse the collection and save the spaces that inspire you."
                      actionLabel="Explore properties"
                      actionTo="/properties"
                    />
                  ))}
                </div>
              </>
            )}

            {activeTab === 'favorites' && (
              <div className="dashboard-card">
                <div className="dashboard-card__head">
                  <h2>Saved properties</h2>
                  {favoritesDemo && savedProperties.length > 0 && <span className="badge badge--gold">Demo listings</span>}
                </div>
                {favoritesLoading && <p className="api-notice" role="status">Loading saved properties…</p>}
                {favoritesError && <p className={noticeType(favoritesError)} role={noticeRole(favoritesError)}>{favoritesError}</p>}
                {!favoritesLoading && (savedProperties.length ? (
                  <div className="dashboard-list">
                    {savedProperties.map((property) => (
                      <div key={property.id} className="dashboard-list__row">
                        <img src={property.images[0]} alt="" />
                        <div>
                          <Link to={`/properties/${property.id}`}>{property.title}</Link>
                          <span>{property.city}, {property.country} · {formatListingPrice(property)}</span>
                        </div>
                        <button type="button" onClick={() => { removeFavorite(property.id); showToast('Removed from favorites.') }} aria-label={`Remove ${property.title}`}>
                          <Trash2 size={17} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="Nothing saved yet" message="Tap the heart on any property to keep it here." actionLabel="Find properties" actionTo="/properties" />
                ))}
              </div>
            )}

            {activeTab === 'viewings' && (
              <div className="dashboard-card">
                <div className="dashboard-card__head">
                  <h2>Scheduled viewings</h2>
                  {activityDemo.viewings && viewings.length > 0 && <span className="badge badge--gold">Demo data</span>}
                </div>
                {activityLoading.viewings && <p className="api-notice" role="status">Loading viewings…</p>}
                {activityError.viewings && <p className={noticeType(activityError.viewings)} role={noticeRole(activityError.viewings)}>{activityError.viewings}</p>}
                {!activityLoading.viewings && (viewings.length ? (
                  <div className="dashboard-table">
                    <div className="dashboard-table__head"><span>Name</span><span>Date</span><span>Time</span><span>Status</span></div>
                    {viewings.map((item) => (
                      <div className="dashboard-table__row" key={item.id}>
                        <span>{item.name}</span><span>{item.date}</span><span>{item.time}</span>
                        <span className="status-pill status-pill--pending">{item.status}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="No viewings scheduled" message="Request a viewing from any property page to see it here." actionLabel="Browse properties" actionTo="/properties" />
                ))}
              </div>
            )}

            {activeTab === 'inquiries' && (
              <div className="dashboard-card">
                <div className="dashboard-card__head">
                  <h2>Property inquiries</h2>
                  {activityDemo.inquiries && inquiries.length > 0 && <span className="badge badge--gold">Demo data</span>}
                </div>
                {activityLoading.inquiries && <p className="api-notice" role="status">Loading inquiries…</p>}
                {activityError.inquiries && <p className={noticeType(activityError.inquiries)} role={noticeRole(activityError.inquiries)}>{activityError.inquiries}</p>}
                {!activityLoading.inquiries && (inquiries.length ? (
                  <div className="dashboard-list">
                    {inquiries.map((item) => (
                      <div key={item.id} className="dashboard-list__row dashboard-list__row--text">
                        <div>
                          <strong>{item.subject}</strong>
                          <span>{item.email} · {new Date(item.createdAt).toLocaleDateString()}</span>
                          <p>{item.message}</p>
                        </div>
                        <span className="status-pill status-pill--pending">{item.status}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="No inquiries yet" message="Contact an agent from a property page to start a conversation." actionLabel="Meet our agents" actionTo="/agents" />
                ))}
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="dashboard-forms">
                <form className="dashboard-card" onSubmit={saveProfile}>
                  <div className="dashboard-card__head"><h2>Profile details</h2></div>
                  <label className="form-field">
                    <span>Full name</span>
                    <input type="text" value={profileForm.name} onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })} />
                  </label>
                  <label className="form-field">
                    <span>Email address</span>
                    <input type="email" value={user?.email || ''} disabled />
                  </label>
                  <label className="form-field">
                    <span>Phone number</span>
                    <input type="tel" value={profileForm.phone} onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })} placeholder="+234 800 000 0000" />
                  </label>
                  {profileError && <p className="form-alert" role="alert">{profileError}</p>}
                  <button type="submit" className="btn btn--gold">Save Changes</button>
                </form>

                <form className="dashboard-card" onSubmit={savePassword}>
                  <div className="dashboard-card__head"><h2>Change password</h2></div>
                  <label className="form-field">
                    <span>Current password</span>
                    <input type="password" value={passwordForm.current} onChange={(event) => setPasswordForm({ ...passwordForm, current: event.target.value })} autoComplete="current-password" />
                  </label>
                  <label className="form-field">
                    <span>New password</span>
                    <input type="password" value={passwordForm.next} onChange={(event) => setPasswordForm({ ...passwordForm, next: event.target.value })} autoComplete="new-password" />
                  </label>
                  <label className="form-field">
                    <span>Confirm new password</span>
                    <input type="password" value={passwordForm.confirm} onChange={(event) => setPasswordForm({ ...passwordForm, confirm: event.target.value })} autoComplete="new-password" />
                  </label>
                  {passwordError && <p className="form-alert" role="alert">{passwordError}</p>}
                  <button type="submit" className="btn btn--outline-dark">Update Password</button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

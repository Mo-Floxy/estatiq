import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BadgeCheck, BriefcaseBusiness, CheckCircle2, FileText, LayoutDashboard,
  ClipboardList, ShieldCheck, Trash2, Users, XCircle,
} from 'lucide-react'
import EmptyState from '../components/EmptyState'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, isNetworkError } from '../services/api'
import { formatListingPrice } from '../utils/format'
import { normalisePropertyList } from '../utils/normaliseProperty'

function asArray(value, ...keys) {
  if (Array.isArray(value)) return value
  if (!value || typeof value !== 'object') return []
  for (const key of keys) {
    if (Array.isArray(value[key])) return value[key]
  }
  return []
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString()
}

const adminTabs = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'listings', label: 'Listing approvals', icon: ClipboardList },
  { id: 'inquiries', label: 'Inquiries', icon: FileText },
  { id: 'users', label: 'Users & roles', icon: Users },
]

const agentTabs = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'listings', label: 'My submissions', icon: ClipboardList },
  { id: 'inquiries', label: 'My inquiries', icon: FileText },
]

export default function Workspace() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const isAdmin = user?.role === 'admin'
  const tabs = isAdmin ? adminTabs : agentTabs

  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState({})
  const [properties, setProperties] = useState([])
  const [users, setUsers] = useState([])
  const [inquiries, setInquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setNotice('')

    try {
      if (isAdmin) {
        const [statsData, pendingData, usersData, inquiryData] = await Promise.all([
          api.admin.stats(),
          api.admin.pendingProperties(),
          api.admin.users(),
          api.admin.inquiries(),
        ])
        setStats(statsData?.stats || statsData || {})
        setProperties(normalisePropertyList(asArray(pendingData, 'properties', 'items')))
        setUsers(asArray(usersData, 'users', 'items'))
        setInquiries(asArray(inquiryData, 'inquiries', 'items'))
      } else {
        const [listingData, inquiryData] = await Promise.all([
          api.properties.list({ status: 'pending_approval', agentId: user?.id, limit: 100 }),
          api.inquiries.list(),
        ])
        const list = asArray(listingData, 'properties', 'items')
        setProperties(normalisePropertyList(list))
        setInquiries(asArray(inquiryData, 'inquiries', 'items'))
        setStats({
          pendingApprovals: listingData?.total ?? list.length,
          inquiries: inquiryData?.total ?? asArray(inquiryData, 'inquiries', 'items').length,
        })
      }
    } catch (error) {
      if (isNetworkError(error)) {
        setNotice('API unavailable. Connect the Express backend to manage live approvals and users.')
      } else {
        setNotice(error.message)
      }
      setStats({})
      setProperties([])
      setUsers([])
      setInquiries([])
    } finally {
      setLoading(false)
    }
  }, [isAdmin, user?.id])

  useEffect(() => {
    load()
  }, [load])

  const runAction = async (key, action, successMessage) => {
    setBusyId(key)
    try {
      await action()
      showToast(successMessage)
      await load()
    } catch (error) {
      showToast(error.message || 'That action could not be completed.', 'info')
    } finally {
      setBusyId('')
    }
  }

  const statCards = useMemo(() => {
    const values = isAdmin
      ? [
          ['Total properties', stats.totalProperties],
          ['Published listings', stats.publishedListings],
          ['Pending approvals', stats.pendingApprovals],
          ['Registered users', stats.totalUsers],
        ]
      : [
          ['Pending submissions', stats.pendingApprovals],
          ['Inquiries', stats.inquiries],
          ['Role', 'Agent'],
          ['Access', 'Submission & inquiry tools'],
        ]
    return values
  }, [isAdmin, stats])

  return (
    <div className="workspace-page">
      <div className="container container--padded">
        <header className="dashboard-header">
          <div>
            <span className="eyebrow">{isAdmin ? 'Administration' : 'Agent Workspace'}</span>
            <h1>{isAdmin ? 'ESTATIQ Control Room' : `Welcome, ${user?.name?.split(' ')[0] || 'advisor'}.`}</h1>
            <p>
              {isAdmin
                ? 'Review submissions, manage access and keep the collection accurate.'
                : 'Track your submitted listings and the inquiries sent to you.'}
            </p>
          </div>
          <span className="badge badge--gold">{isAdmin ? 'Administrator' : 'Property Advisor'}</span>
        </header>

        {notice && <div className="api-notice" role="status">{notice}</div>}

        <div className="workspace-layout">
          <aside className="dashboard-nav">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                className={activeTab === id ? 'is-active' : ''}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={17} /> {label}
              </button>
            ))}
            <Link to="/dashboard" className="dashboard-nav__link">Personal dashboard</Link>
          </aside>

          <div className="workspace-content">
            {loading ? (
              <div className="loading-grid"><div className="skeleton-card" /><div className="skeleton-card" /></div>
            ) : (
              <>
                {activeTab === 'overview' && (
                  <>
                    <div className="dashboard-stats">
                      {statCards.map(([label, value]) => (
                        <div key={label}><strong>{value ?? '—'}</strong><span>{label}</span></div>
                      ))}
                    </div>
                    <div className="workspace-panel">
                      <div className="dashboard-card__head">
                        <div>
                          <span className="eyebrow">Next steps</span>
                          <h2>{isAdmin ? 'Review queue' : 'Your submissions'}</h2>
                        </div>
                        <button type="button" className="text-link" onClick={() => setActiveTab('listings')}>Open queue</button>
                      </div>
                      {properties.length ? (
                        <div className="workspace-list">
                          {properties.slice(0, 4).map((property) => (
                            <div key={property.id} className="workspace-list__row">
                              <img src={property.images[0]} alt="" />
                              <div>
                                <strong>{property.title}</strong>
                                <span>{property.city} · {formatListingPrice(property)}</span>
                              </div>
                              <span className="status-pill status-pill--pending">{property.status}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <EmptyState
                          title="Nothing awaiting review"
                          message="New submissions will appear here as soon as they are sent."
                          actionLabel="Submit a property"
                          actionTo="/list-property"
                        />
                      )}
                    </div>
                  </>
                )}

                {activeTab === 'listings' && (
                  <div className="workspace-panel">
                    <div className="dashboard-card__head"><h2>{isAdmin ? 'Pending property approvals' : 'My submitted listings'}</h2></div>
                    {properties.length ? (
                      <div className="workspace-list">
                        {properties.map((property) => (
                          <div key={property.id} className="workspace-list__row workspace-list__row--actions">
                            <img src={property.images[0]} alt="" />
                            <div>
                              <Link to={`/properties/${property.id}`}>{property.title}</Link>
                              <span>{property.address} · {formatListingPrice(property)}</span>
                              <span>Submitted {formatDate(property.createdAt)}</span>
                            </div>
                            {isAdmin && (
                              <div className="workspace-actions">
                                <button
                                  type="button"
                                  className="btn btn--gold btn--sm"
                                  disabled={busyId === `${property.id}-approve`}
                                  onClick={() => runAction(`${property.id}-approve`, () => api.properties.approve(property.id, 'approve'), 'Listing approved and published.')}
                                >
                                  <CheckCircle2 size={14} /> Approve
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--outline-dark btn--sm"
                                  disabled={busyId === `${property.id}-reject`}
                                  onClick={() => runAction(`${property.id}-reject`, () => api.properties.approve(property.id, 'reject'), 'Listing rejected.')}
                                >
                                  <XCircle size={14} /> Reject
                                </button>
                              </div>
                            )}
                            {!isAdmin && <span className="status-pill status-pill--pending">{property.status}</span>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState title="No pending listings" message="When a property is submitted for review, it will appear here." />
                    )}
                  </div>
                )}

                {activeTab === 'inquiries' && (
                  <div className="workspace-panel">
                    <div className="dashboard-card__head"><h2>{isAdmin ? 'All inquiries' : 'Inquiries sent to you'}</h2></div>
                    {inquiries.length ? (
                      <div className="workspace-list workspace-list--text">
                        {inquiries.map((item) => (
                          <div key={item.id} className="workspace-inquiry">
                            <div>
                              <strong>{item.name || item.subject || 'Property inquiry'}</strong>
                              <span>{item.email} · {formatDate(item.createdAt || item.created_at)}</span>
                              <p>{item.message}</p>
                            </div>
                            <div className="workspace-inquiry__side">
                              <span className={`status-pill status-pill--${['contacted', 'resolved', 'closed'].includes(item.status) ? 'success' : 'pending'}`}>
                                {item.status === 'contacted' ? 'Responded' : item.status}
                              </span>
                              {!['contacted', 'resolved', 'closed'].includes(item.status) && (
                                <button
                                  type="button"
                                  className="btn btn--outline-dark btn--sm"
                                  disabled={busyId === `${item.id}-responded`}
                                  onClick={() => runAction(`${item.id}-responded`, () => api.inquiries.setStatus(item.id, 'contacted'), 'Inquiry marked as responded.')}
                                >
                                  Mark responded
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState title="No inquiries yet" message="Messages from property pages will appear here." />
                    )}
                  </div>
                )}

                {isAdmin && activeTab === 'users' && (
                  <div className="workspace-panel">
                    <div className="dashboard-card__head"><h2>Users &amp; roles</h2></div>
                    {users.length ? (
                      <div className="admin-table">
                        <div className="admin-table__head"><span>Name</span><span>Email</span><span>Role</span><span>Actions</span></div>
                        {users.map((item) => (
                          <div key={item.id} className="admin-table__row">
                            <span>{item.name}</span>
                            <span>{item.email}</span>
                            <span>
                              <select
                                value={item.role}
                                onChange={(event) => runAction(`${item.id}-role`, () => api.admin.setUserRole(item.id, event.target.value), 'User role updated.')}
                                aria-label={`Change role for ${item.name}`}
                              >
                                <option value="user">User</option>
                                <option value="agent">Agent</option>
                                <option value="admin">Admin</option>
                              </select>
                            </span>
                            <span>
                              <button
                                type="button"
                                className="workspace-icon-button"
                                disabled={item.id === user?.id || busyId === `${item.id}-delete`}
                                onClick={() => {
                                  if (window.confirm(`Remove ${item.name}? This cannot be undone.`)) {
                                    runAction(`${item.id}-delete`, () => api.admin.removeUser(item.id), 'User removed.')
                                  }
                                }}
                                aria-label={`Remove ${item.name}`}
                              >
                                <Trash2 size={16} />
                              </button>
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState title="No users found" message="Registered accounts will appear here." />
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="workspace-shortcuts">
          <Link to="/properties"><BadgeCheck size={17} /> Browse collection</Link>
          <Link to="/list-property"><BriefcaseBusiness size={17} /> Submit a listing</Link>
          <Link to="/compare"><ShieldCheck size={17} /> Compare properties</Link>
        </div>
      </div>
    </div>
  )
}

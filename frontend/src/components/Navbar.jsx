import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, UserRound, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { useComparison } from '../context/ComparisonContext'

const primaryLinks = [
  { label: 'Home', to: '/' },
  { label: 'Explore Properties', to: '/properties' },
  { label: 'Map', to: '/map' },
  { label: 'Buy', to: '/properties?listingType=buy' },
  { label: 'Rent', to: '/properties?listingType=rent' },
  { label: 'Agents', to: '/agents' },
  { label: 'About', to: '/about' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const { isAuthenticated, user, logout } = useAuth()
  const { favoriteCount } = useFavorites()
  const { comparisonCount } = useComparison()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  const darkHeroRoutes = ['/', '/properties', '/map', '/agents', '/about', '/contact', '/list-property', '/privacy', '/terms']
  const hasDarkHero = darkHeroRoutes.includes(location.pathname)
  const isLinkActive = (to) => {
    const [path, query] = to.split('?')
    if (path !== location.pathname) return false
    if (!query) return !location.search
    return location.search.includes(query)
  }

  return (
    <>
      <header className={`site-header ${scrolled || menuOpen || !hasDarkHero ? 'site-header--solid' : ''}`}>
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label="ESTATIQ home">
            <span className="brand__mark">E</span>
            <span className="brand__text">
              ESTATIQ
              <small>FIND YOUR SPACE</small>
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Main navigation">
            {primaryLinks.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                className={() => `nav-link ${isLinkActive(link.to) ? 'is-active' : ''}`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <Link to="/compare" className="header-actions__icon" aria-label={`Compare properties, ${comparisonCount} selected`}>
              <span className="header-actions__label">Compare</span>
              {comparisonCount > 0 && <span className="count-pill">{comparisonCount}</span>}
            </Link>
            <Link to="/dashboard#favorites" className="header-actions__icon" aria-label={`Saved properties, ${favoriteCount} saved`}>
              <span className="header-actions__label">Saved</span>
              {favoriteCount > 0 && <span className="count-pill">{favoriteCount}</span>}
            </Link>
            {(user?.role === 'agent' || user?.role === 'admin') && (
              <Link to="/workspace" className="header-actions__icon">
                <span className="header-actions__label">{user.role === 'admin' ? 'Admin' : 'Workspace'}</span>
              </Link>
            )}
            {isAuthenticated ? (
              <div className="header-user">
                <Link to="/dashboard" className="header-user__link">
                  <UserRound size={17} />
                  <span>{user?.name?.split(' ')[0] || 'Account'}</span>
                </Link>
                <button type="button" className="header-user__logout" onClick={logout} title="Sign out">
                  Sign out
                </button>
              </div>
            ) : (
              <Link to="/login" className="header-login">
                <UserRound size={17} />
                Login
              </Link>
            )}
            <Link to="/list-property" className="btn btn--gold btn--sm">
              List Your Property
            </Link>
            <button
              type="button"
              className="mobile-menu-button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-menu ${menuOpen ? 'mobile-menu--open' : ''}`} id="mobile-navigation">
        <nav aria-label="Mobile navigation">
          {primaryLinks.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              className={() => `mobile-menu__link ${isLinkActive(link.to) ? 'is-active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}
          <div className="mobile-menu__divider" />
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="mobile-menu__link">My Dashboard</Link>
              {(user?.role === 'agent' || user?.role === 'admin') && (
                <Link to="/workspace" className="mobile-menu__link">{user.role === 'admin' ? 'Admin Control Room' : 'Agent Workspace'}</Link>
              )}
              <Link to="/compare" className="mobile-menu__link">Compare ({comparisonCount})</Link>
              <button type="button" className="mobile-menu__link mobile-menu__button" onClick={logout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="mobile-menu__link">Login</Link>
              <Link to="/register" className="mobile-menu__link">Create Account</Link>
            </>
          )}
          <Link to="/list-property" className="btn btn--gold mobile-menu__cta">
            List Your Property
          </Link>
        </nav>
        <p className="mobile-menu__tagline">Find Your Space. Experience the Extraordinary.</p>
      </div>
    </>
  )
}

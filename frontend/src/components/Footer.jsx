import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AtSign, Briefcase, Camera, Mail, MapPin, Phone, Play, Users, ArrowRight } from 'lucide-react'
import { useToast } from '../context/ToastContext'

const exploreLinks = [
  { label: 'All Properties', to: '/properties' },
  { label: 'Buy', to: '/properties?listingType=buy' },
  { label: 'Rent', to: '/properties?listingType=rent' },
  { label: 'Agents', to: '/agents' },
  { label: 'About ESTATIQ', to: '/about' },
  { label: 'List Your Property', to: '/list-property' },
]

const socials = [
  { label: 'Instagram', icon: Camera, href: 'https://www.instagram.com/' },
  { label: 'Facebook', icon: Users, href: 'https://www.facebook.com/' },
  { label: 'X', icon: AtSign, href: 'https://x.com/' },
  { label: 'LinkedIn', icon: Briefcase, href: 'https://www.linkedin.com/' },
  { label: 'YouTube', icon: Play, href: 'https://www.youtube.com/' },
]

export default function Footer() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const { showToast } = useToast()

  const handleSubscribe = (event) => {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.')
      return
    }
    setError('')
    setEmail('')
    showToast('Thank you for subscribing to ESTATIQ insights.')
  }

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-intro">
            <Link to="/" className="brand brand--footer" aria-label="ESTATIQ home">
              <span className="brand__mark">E</span>
              <span className="brand__text">
                ESTATIQ
                <small>FIND YOUR SPACE</small>
              </span>
            </Link>
            <p>
              A considered approach to extraordinary property. We connect discerning buyers,
              tenants and investors with spaces that genuinely feel like home.
            </p>
            <div className="footer-socials">
              {socials.map(({ label, icon: Icon, href }) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label}>
                  <Icon size={17} />
                </a>
              ))}
            </div>
          </div>

          <div className="footer-column">
            <h3>Explore</h3>
            <ul>
              {exploreLinks.map((link) => (
                <li key={link.label}><Link to={link.to}>{link.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="footer-column">
            <h3>Contact</h3>
            <ul className="footer-contact">
              <li><MapPin size={16} /> 14 Adeola Odeku Street, Victoria Island, Lagos</li>
              <li><Phone size={16} /> +234 801 234 5678</li>
              <li><Mail size={16} /> hello@estatiq.example</li>
            </ul>
            <p className="footer-note">Mon — Fri, 9:00am — 6:00pm WAT</p>
          </div>

          <div className="footer-newsletter">
            <h3>Stay inspired</h3>
            <p>Receive curated property discoveries and market notes.</p>
            <form onSubmit={handleSubscribe} noValidate>
              <div className="footer-newsletter__row">
                <input
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Your email address"
                  aria-label="Email address for newsletter"
                  aria-invalid={Boolean(error)}
                />
                <button type="submit" aria-label="Subscribe"><ArrowRight size={18} /></button>
              </div>
              {error && <span className="field-error">{error}</span>}
            </form>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} ESTATIQ. All rights reserved.</p>
          <p className="footer-demo-note">
            Demo platform — all listings shown are sample data, not verified real-world offers.
          </p>
          <div>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

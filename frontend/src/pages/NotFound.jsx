import { Link } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="not-found">
      <span><Compass size={46} /></span>
      <p className="eyebrow">404 · Off the map</p>
      <h1>This space could not be found.</h1>
      <p>The page you are looking for may have moved or never existed.</p>
      <Link to="/" className="btn btn--gold"><ArrowLeft size={17} /> Back to Home</Link>
    </div>
  )
}

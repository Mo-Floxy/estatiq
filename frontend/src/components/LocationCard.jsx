import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

export default function LocationCard({ location }) {
  return (
    <Link to={`/properties?location=${encodeURIComponent(location.name)}`} className="location-card">
      <img src={location.image} alt={`${location.name} cityscape`} loading="lazy" />
      <span className="location-card__shade" />
      <span className="location-card__body">
        <span>
          <strong>{location.name}</strong>
          <small>{location.country}</small>
        </span>
        <span className="location-card__meta">
          <span>{location.count} properties</span>
          <ArrowUpRight size={18} />
        </span>
      </span>
    </Link>
  )
}

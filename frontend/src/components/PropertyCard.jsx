import { motion } from 'framer-motion'
import { Bath, BedDouble, Heart, MapPin, Ruler, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useFavorites } from '../context/FavoritesContext'
import { formatListingPrice, formatNumber } from '../utils/format'

export default function PropertyCard({ property, index = 0 }) {
  const { isFavorite, toggleFavorite } = useFavorites()
  const saved = isFavorite(property.id)

  return (
    <motion.article
      className="property-card"
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.06, 0.3) }}
    >
      <div className="property-card__media">
        <img src={property.images[0]} alt={property.title} loading="lazy" />
        <div className="property-card__badges">
          {property.featured && <span className="badge badge--gold">Featured</span>}
          <span className="badge badge--outline">Demo listing</span>
        </div>
        <button
          type="button"
          className={`favorite-button ${saved ? 'is-active' : ''}`}
          onClick={() => toggleFavorite(property.id)}
          aria-label={saved ? `Remove ${property.title} from favorites` : `Save ${property.title} to favorites`}
          aria-pressed={saved}
        >
          <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
        </button>
        <span className="property-card__type">{property.propertyType}</span>
      </div>

      <div className="property-card__body">
        <p className="property-card__location"><MapPin size={14} /> {property.city}, {property.country}</p>
        <h3><Link to={`/properties/${property.id}`}>{property.title}</Link></h3>
        <p className="property-card__price">{formatListingPrice(property)}</p>
        <div className="property-card__stats">
          <span><BedDouble size={15} /> {property.bedrooms} beds</span>
          <span><Bath size={15} /> {property.bathrooms} baths</span>
          <span><Ruler size={15} /> {formatNumber(property.size)} sqft</span>
        </div>
        <div className="property-card__footer">
          <span className="property-card__listing">{property.listingType === 'buy' ? 'For sale' : 'For rent'}</span>
          <Link to={`/properties/${property.id}`} className="property-card__link">
            View Details <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </motion.article>
  )
}

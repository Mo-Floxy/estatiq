import { Link } from 'react-router-dom'
import { ArrowUpRight, BriefcaseBusiness, Building2, Crown, Home, Palmtree, Trees } from 'lucide-react'

const iconMap = {
  Home,
  Building2,
  Crown,
  Palmtree,
  Trees,
  BriefcaseBusiness,
}

export default function CategoryCard({ category, index = 0 }) {
  const Icon = iconMap[category.icon] || Home

  return (
    <Link
      to={`/properties?category=${category.id}`}
      className="category-card"
      style={{ '--delay': `${index * 0.05}s` }}
    >
      <img src={category.image} alt="" loading="lazy" />
      <span className="category-card__overlay" />
      <span className="category-card__icon"><Icon size={22} strokeWidth={1.6} /></span>
      <span className="category-card__content">
        <strong>{category.name}</strong>
        <small>{category.description}</small>
      </span>
      <ArrowUpRight className="category-card__arrow" size={20} />
    </Link>
  )
}

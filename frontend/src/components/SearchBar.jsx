import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpDown, Building2, DollarSign, MapPin, Search } from 'lucide-react'
import { categories } from '../data/seed'

const emptyForm = {
  location: '',
  listingType: 'buy',
  category: '',
  minPrice: '',
  maxPrice: '',
}

export default function SearchBar({ compact = false }) {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    if (error) setError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const min = form.minPrice === '' ? null : Number(form.minPrice)
    const max = form.maxPrice === '' ? null : Number(form.maxPrice)

    if (min !== null && min < 0) return setError('Minimum price cannot be negative.')
    if (max !== null && max < 0) return setError('Maximum price cannot be negative.')
    if (min !== null && max !== null && min > max) {
      return setError('Minimum price must be lower than maximum price.')
    }

    const params = new URLSearchParams()
    if (form.location.trim()) params.set('location', form.location.trim())
    if (form.listingType) params.set('listingType', form.listingType)
    if (form.category) params.set('category', form.category)
    if (min !== null) params.set('minPrice', String(min))
    if (max !== null) params.set('maxPrice', String(max))

    navigate(`/properties${params.size ? `?${params.toString()}` : ''}`)
  }

  return (
    <form className={`search-bar ${compact ? 'search-bar--compact' : ''}`} onSubmit={handleSubmit}>
      <div className="search-bar__grid">
        <label className="search-field">
          <span className="search-field__label"><MapPin size={14} /> Location</span>
          <input
            type="text"
            value={form.location}
            onChange={update('location')}
            placeholder="City, address or area"
            aria-label="Location"
          />
        </label>

        <label className="search-field">
          <span className="search-field__label"><Building2 size={14} /> Property type</span>
          <select value={form.category} onChange={update('category')} aria-label="Property type">
            <option value="">All types</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>

        <label className="search-field">
          <span className="search-field__label"><ArrowUpDown size={14} /> Listing</span>
          <select value={form.listingType} onChange={update('listingType')} aria-label="Buy or rent">
            <option value="buy">Buy</option>
            <option value="rent">Rent</option>
          </select>
        </label>

        <label className="search-field">
          <span className="search-field__label"><DollarSign size={14} /> Min price</span>
          <input
            type="number"
            min="0"
            value={form.minPrice}
            onChange={update('minPrice')}
            placeholder="No min"
            aria-label="Minimum price"
          />
        </label>

        <label className="search-field">
          <span className="search-field__label"><DollarSign size={14} /> Max price</span>
          <input
            type="number"
            min="0"
            value={form.maxPrice}
            onChange={update('maxPrice')}
            placeholder="No max"
            aria-label="Maximum price"
          />
        </label>

        <button type="submit" className="btn btn--gold search-bar__submit">
          <Search size={18} />
          <span>Search</span>
        </button>
      </div>
      {error && <p className="search-bar__error" role="alert">{error}</p>}
      <p className="search-bar__hint">
        Prices are shown in USD for consistent comparison across demo listings.
      </p>
    </form>
  )
}

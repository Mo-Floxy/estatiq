import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, Play } from 'lucide-react'
import SearchBar from '../components/SearchBar'
import SectionHeading from '../components/SectionHeading'
import PropertyCard from '../components/PropertyCard'
import CategoryCard from '../components/CategoryCard'
import WhyChooseItem from '../components/WhyChooseItem'
import LocationCard from '../components/LocationCard'
import {
  categories as seedCategories,
  locations as seedLocations,
  properties as seedProperties,
  whyChooseUs,
} from '../data/seed'
import { api, isNetworkError } from '../services/api'
import { normalisePropertyList } from '../utils/normaliseProperty'

const seedFeatured = seedProperties.filter((property) => property.featured).slice(0, 3)

function extractList(payload, keys) {
  if (Array.isArray(payload)) return payload
  if (payload && typeof payload === 'object') {
    for (const key of keys) {
      if (Array.isArray(payload[key])) return payload[key]
    }
  }
  return []
}

function keyFor(value) {
  return String(value || '').trim().toLowerCase()
}

/** Keep API categories usable by the existing cards and /properties?category links. */
function normaliseCategories(rawList, propertyList) {
  const seedByKey = new Map()
  seedCategories.forEach((category) => {
    seedByKey.set(keyFor(category.id), category)
    seedByKey.set(keyFor(category.name), category)
  })

  const fallbackImage =
    propertyList.find((property) => property.images?.[0])?.images[0] ||
    seedCategories.find((category) => category.image)?.image ||
    ''

  return rawList.filter(Boolean).map((raw, index) => {
    const slug = raw.slug || raw.category_slug || ''
    const id = slug || raw.id || `category-${index}`
    const seedMatch = seedByKey.get(keyFor(id)) || seedByKey.get(keyFor(raw.name))

    return {
      id,
      slug,
      name: raw.name || seedMatch?.name || 'Property category',
      icon: raw.icon || seedMatch?.icon || 'Home',
      image: raw.image || raw.image_url || raw.imageUrl || seedMatch?.image || fallbackImage,
      description: raw.description || seedMatch?.description || 'Browse available properties in this category.',
    }
  })
}

/**
 * LocationCard expects name/country/image/count. When the API omits imagery we
 * only borrow a neutral visual from a matching demo location, or from a property
 * in that city. Counts are never invented — "Browse" is displayed when unknown.
 */
function normaliseLocations(rawList, propertyList) {
  const seedByKey = new Map()
  seedLocations.forEach((location) => seedByKey.set(keyFor(location.name), location))

  const propertyByCity = new Map()
  propertyList.forEach((property) => {
    const key = keyFor(property.city)
    if (key && !propertyByCity.has(key) && property.images?.[0]) {
      propertyByCity.set(key, property)
    }
  })

  const fallbackImage =
    seedLocations.find((location) => location.image)?.image ||
    propertyList.find((property) => property.images?.[0])?.images[0] ||
    ''

  return rawList
    .filter(Boolean)
    .map((raw, index) => {
      const name = raw.name || raw.city || raw.city_name || raw.cityName || ''
      if (!name) return null

      const key = keyFor(name)
      const seedMatch = seedByKey.get(key)
      const propertyMatch = propertyByCity.get(key)
      const count = raw.count ?? raw.propertyCount ?? raw.properties_count ?? 'Browse'
      const numericCount = Number(count)

      return {
        id: raw.id || key || `location-${index}`,
        name,
        country: raw.country || propertyMatch?.country || seedMatch?.country || '',
        image:
          raw.image ||
          raw.image_url ||
          raw.imageUrl ||
          seedMatch?.image ||
          propertyMatch?.images?.[0] ||
          fallbackImage,
        description: raw.description || seedMatch?.description || 'Explore properties in this location.',
        count: Number.isFinite(numericCount) ? numericCount : 'Browse',
      }
    })
    .filter(Boolean)
}

export default function Home() {
  const [featured, setFeatured] = useState(seedFeatured)
  const [categoryData, setCategoryData] = useState(seedCategories)
  const [locationData, setLocationData] = useState(seedLocations)
  const [sources, setSources] = useState({ featured: 'demo', categories: 'demo', locations: 'demo' })
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    Promise.allSettled([
      api.properties.list({ featured: true, limit: 3 }),
      api.categories(),
      api.locations(),
    ]).then(([propertiesResult, categoriesResult, locationsResult]) => {
      if (!active) return

      let nextProperties = seedFeatured
      let nextCategories = seedCategories
      let nextLocations = seedLocations
      const nextSources = { featured: 'demo', categories: 'demo', locations: 'demo' }
      const messages = []

      if (propertiesResult.status === 'fulfilled') {
        const raw = extractList(propertiesResult.value, ['properties', 'items', 'results', 'data'])
        const normalised = normalisePropertyList(raw.filter(Boolean))
          .filter((property) => property.featured)
          .slice(0, 3)

        if (normalised.length) {
          nextProperties = normalised
          nextSources.featured = 'api'
        } else {
          messages.push('No featured properties are published yet — showing demo listings.')
        }
      } else {
        messages.push(
          isNetworkError(propertiesResult.reason)
            ? 'API unavailable — showing demo listings.'
            : 'Featured properties could not be loaded — showing demo listings.',
        )
      }

      if (categoriesResult.status === 'fulfilled') {
        const raw = extractList(categoriesResult.value, ['categories', 'items', 'results', 'data'])
        const normalised = normaliseCategories(raw, nextProperties)
        if (normalised.length) {
          nextCategories = normalised
          nextSources.categories = 'api'
        } else {
          messages.push('No categories are available yet — showing demo categories.')
        }
      } else {
        messages.push(
          isNetworkError(categoriesResult.reason)
            ? 'API unavailable — showing demo categories.'
            : 'Categories could not be loaded — showing demo categories.',
        )
      }

      if (locationsResult.status === 'fulfilled') {
        const raw = extractList(locationsResult.value, ['locations', 'items', 'results', 'data'])
        const normalised = normaliseLocations(raw, nextProperties)
        if (normalised.length) {
          nextLocations = normalised
          nextSources.locations = 'api'
        } else {
          messages.push('No locations are available yet — showing demo locations.')
        }
      } else {
        messages.push(
          isNetworkError(locationsResult.reason)
            ? 'API unavailable — showing demo locations.'
            : 'Locations could not be loaded — showing demo locations.',
        )
      }

      setFeatured(nextProperties)
      setCategoryData(nextCategories)
      setLocationData(nextLocations)
      setSources(nextSources)
      setNotice(messages.join(' '))
    })

    return () => {
      active = false
    }
  }, [])

  const demoLabels = [
    sources.featured === 'demo' && 'featured properties',
    sources.categories === 'demo' && 'categories',
    sources.locations === 'demo' && 'locations',
  ].filter(Boolean)

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="hero__background">
          <img
            src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2200&q=88"
            alt="Contemporary luxury residence at dusk"
            fetchPriority="high"
          />
        </div>
        <div className="hero__content container">
          <motion.div
            className="hero__copy"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
          >
            <span className="hero__eyebrow">ESTATIQ · PRIVATE PROPERTY COLLECTION</span>
            <h1>Discover Spaces<br />That Define Living.</h1>
            <p>
              Explore exceptional properties, discover extraordinary locations and find a place
              that feels like yours.
            </p>
            <div className="hero__actions">
              <Link to="/properties" className="btn btn--gold">Explore Properties <ArrowRight size={17} /></Link>
              <Link to="/properties/est-003" className="btn btn--glass">
                <Play size={15} fill="currentColor" /> View Signature Residence
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35 }}
          >
            <SearchBar />
          </motion.div>
        </div>
        <a href="#featured" className="hero__scroll" aria-label="Scroll to featured properties">
          <ArrowDown size={18} />
        </a>
      </section>

      {/* Featured properties */}
      <section className="section section--ivory" id="featured">
        <div className="container">
          {notice && <div className="api-notice" role="status">{notice}</div>}
          <SectionHeading
            eyebrow="Curated Collection"
            title="Featured Properties"
            description={
              sources.featured === 'demo'
                ? 'A small selection of remarkable spaces from our current demo collection.'
                : 'A small selection of remarkable spaces from our current collection.'
            }
            actionLabel="View All Properties"
            actionTo="/properties"
          />
          <div className="property-grid property-grid--featured">
            {featured.map((property, index) => (
              <PropertyCard key={property.id} property={property} index={index} />
            ))}
          </div>
          {sources.featured === 'demo' ? (
            <p className="section__disclaimer">
              Demo listings are for development and illustration only. They are not verified real-world properties.
            </p>
          ) : demoLabels.length ? (
            <p className="section__disclaimer">
              Development demo data is shown for {demoLabels.join(', ')}.
            </p>
          ) : null}
        </div>
      </section>

      {/* Categories */}
      <section className="section section--white">
        <div className="container">
          <SectionHeading
            eyebrow="Browse by Type"
            title="Explore by Category"
            description="From private villas to landmark penthouses, find the property that fits your vision."
          />
          <div className="category-grid">
            {categoryData.map((category, index) => (
              <CategoryCard key={category.id} category={category} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* Why choose */}
      <section className="section section--forest why-section">
        <div className="container">
          <div className="why-section__heading">
            <span className="eyebrow eyebrow--light">The ESTATIQ Difference</span>
            <h2>Why Choose ESTATIQ?</h2>
            <p>
              Technology with a human touch — considered tools, trustworthy information and a
              better way to discover property.
            </p>
          </div>
          <div className="why-grid">
            {whyChooseUs.map((item) => <WhyChooseItem key={item.title} item={item} />)}
          </div>
        </div>
      </section>

      {/* Locations */}
      <section className="section section--ivory">
        <div className="container">
          <SectionHeading
            eyebrow="Destination Guide"
            title="Featured Locations"
            description="Discover the neighbourhoods and cities shaping the way people live."
            actionLabel="Explore All"
            actionTo="/properties"
          />
          <div className="location-grid">
            {locationData.map((location) => (
              <LocationCard key={location.id || location.name} location={location} />
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="cta-section">
        <div className="container cta-section__inner">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <span className="eyebrow eyebrow--light">Begin Your Search</span>
            <h2>Your Next Chapter Starts With the Right Property.</h2>
            <p>
              Explore our collection, save what inspires you and take the next step with confidence.
            </p>
            <Link to="/properties" className="btn btn--gold btn--lg">
              Explore Properties <ArrowRight size={18} />
            </Link>
          </motion.div>
        </div>
      </section>
    </>
  )
}

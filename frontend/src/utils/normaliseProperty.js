/** Normalise API rows (snake_case) and seed records (camelCase) into one shape. */
function parseMaybeJson(value, fallback = []) {
  if (Array.isArray(value)) return value
  if (typeof value !== 'string' || !value.trim()) return fallback
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

function coordinate(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function imageUrl(item) {
  if (typeof item === 'string') return item
  return item?.image_url || item?.url || item?.imageUrl || item?.image || ''
}

function names(items) {
  return parseMaybeJson(items)
    .map((item) => (typeof item === 'string' ? item : item?.name || item?.amenity || item?.title || ''))
    .filter(Boolean)
}

export function normaliseProperty(raw) {
  if (!raw) return null
  const images = parseMaybeJson(raw.images).map(imageUrl).filter(Boolean)
  const panoramas = parseMaybeJson(raw.panoramas).map((item) => {
    if (typeof item === 'string') return { name: 'Panoramic view', url: item }
    return { name: item?.name || 'Panoramic view', url: item?.url || item?.panorama_url || item?.image_url || '' }
  }).filter((item) => item.url)

  const city = raw.city || raw.city_name || ''
  const location = raw.location || ''
  const address = raw.address || raw.full_address || location

  return {
    ...raw,
    id: raw.id ?? raw.property_id,
    title: raw.title || 'Untitled property',
    city: city || location.split(',')[0]?.trim() || '',
    country: raw.country || '',
    address: address || `${city}, ${raw.country || ''}`.trim(),
    price: Number(raw.price) || 0,
    currency: raw.currency || 'USD',
    listingType: raw.listingType || raw.listing_type || 'buy',
    category: raw.category || raw.category_slug || raw.categorySlug || '',
    propertyType: raw.propertyType || raw.property_type || 'Property',
    bedrooms: Number(raw.bedrooms ?? raw.bedrooms_count) || 0,
    bathrooms: Number(raw.bathrooms ?? raw.bathrooms_count) || 0,
    size: Number(raw.size ?? raw.size_sqft ?? raw.sqft ?? raw.area_sqft) || 0,
    featured: Boolean(raw.featured),
    demo: raw.demo === undefined ? true : Boolean(raw.demo),
    verified: Boolean(raw.verified),
    status: raw.status || 'published',
    createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
    description: raw.description || '',
    images: images.length ? images : ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80'],
    panoramas,
    amenities: names(raw.amenities),
    features: names(raw.features),
    agentId: raw.agentId ?? raw.agent_id ?? null,
    agent: raw.agent || null,
    similar: raw.similar || [],
    latitude: coordinate(raw.latitude ?? raw.lat),
    longitude: coordinate(raw.longitude ?? raw.lng),
  }
}

export function normalisePropertyList(list = []) {
  return (Array.isArray(list) ? list : []).map(normaliseProperty).filter(Boolean)
}

export function normaliseAgent(raw) {
  if (!raw) return null
  return {
    ...raw,
    id: raw.id ?? raw.agent_id,
    name: raw.name || 'ESTATIQ Advisor',
    role: raw.role || raw.title || 'Property Advisor',
    location: raw.location || '',
    experience: Number(raw.experience ?? raw.years_experience) || 0,
    phone: raw.phone || '',
    email: raw.email || '',
    image: raw.image || raw.photo || raw.avatar || '',
    bio: raw.bio || '',
  }
}

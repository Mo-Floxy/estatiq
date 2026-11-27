import { parseJson } from './http.js'

/** Never expose password hashes or internal columns in API responses. */
export function serializeUser(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone ?? '',
    avatar: row.avatar ?? null,
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at,
  }
}

export function serializeAgent(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    // `role` is the public-facing job title used by the frontend seed data.
    role: row.title ?? 'Property Advisor',
    title: row.title ?? null,
    location: row.location ?? '',
    experience: Number(row.experience ?? 0),
    phone: row.phone ?? '',
    email: row.email ?? '',
    image: row.image ?? null,
    bio: row.bio ?? '',
    userId: row.user_id ?? null,
    isDemo: Boolean(row.is_demo),
    ...(row.listing_count !== undefined ? { listingCount: Number(row.listing_count) } : {}),
    createdAt: row.created_at,
  }
}

/**
 * Maps snake_case database rows to the camelCase shape used by the frontend.
 * Relations are attached only when the caller fetched them.
 */
export function serializeProperty(row, options = {}) {
  if (!row) return null

  const { images, amenities, similar, includeImageDetails = false } = options
  const property = {
    id: row.id,
    title: row.title,
    description: row.description,
    price: Number(row.price),
    currency: row.currency ?? 'USD',
    listingType: row.listing_type,
    category: row.category_slug ?? row.category_id,
    categoryId: row.category_id,
    ...(row.category_name ? { categoryName: row.category_name } : {}),
    propertyType: row.property_type ?? '',
    address: row.address ?? '',
    city: row.city ?? '',
    country: row.country ?? '',
    state: row.state ?? '',
    bedrooms: Number(row.bedrooms ?? 0),
    bathrooms: Number(row.bathrooms ?? 0),
    size: Number(row.size ?? 0),
    featured: Boolean(row.featured),
    demo: Boolean(row.demo),
    verified: Boolean(row.verified),
    status: row.status,
    approvalStatus: row.approval_status,
    agentId: row.agent_id ?? null,
    agent: row.agent_name
      ? {
          id: row.agent_id,
          name: row.agent_name,
          title: row.agent_title ?? null,
          image: row.agent_image ?? null,
        }
      : null,
    latitude: row.latitude === null || row.latitude === undefined ? null : Number(row.latitude),
    longitude: row.longitude === null || row.longitude === undefined ? null : Number(row.longitude),
    features: parseJson(row.features, []),
    panoramas: parseJson(row.panoramas, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }

  if (images !== undefined) {
    property.images = images.map((image) => (typeof image === 'string' ? image : image.url))
    if (includeImageDetails) {
      property.imageDetails = images.map((image) =>
        typeof image === 'string'
          ? { url: image, altText: '', isPrimary: false }
          : {
              id: image.id,
              url: image.url,
              altText: image.alt_text ?? '',
              isPrimary: Boolean(image.is_primary),
            },
      )
    }
  }

  if (amenities !== undefined) {
    property.amenities = amenities.map((amenity) =>
      typeof amenity === 'string' ? amenity : amenity.amenity,
    )
  }

  if (similar !== undefined) {
    property.similar = similar.map((item) => serializeProperty(item, { images: item.images }))
  }

  if (row.favorite_count !== undefined) {
    property.favoriteCount = Number(row.favorite_count)
  }

  return property
}

export function serializeInquiry(row) {
  if (!row) return null
  return {
    id: row.id,
    propertyId: row.property_id ?? null,
    propertyTitle: row.property_title ?? null,
    agentId: row.agent_id ?? null,
    userId: row.user_id ?? null,
    name: row.name,
    email: row.email,
    subject: row.subject ?? '',
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function serializeAppointment(row) {
  if (!row) return null
  return {
    id: row.id,
    propertyId: row.property_id ?? null,
    propertyTitle: row.property_title ?? null,
    agentId: row.agent_id ?? null,
    userId: row.user_id ?? null,
    name: row.name,
    email: row.email,
    phone: row.phone ?? '',
    date: row.date,
    time: typeof row.time === 'string' ? row.time.slice(0, 5) : row.time,
    message: row.message ?? '',
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

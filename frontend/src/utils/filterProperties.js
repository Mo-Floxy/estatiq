/**
 * Client-side filter fallback used only when the REST API is unavailable.
 * The same filter contract is implemented server-side in the Express API.
 */
export function filterProperties(source, filters) {
  const query = (filters.location || '').trim().toLowerCase()
  const minPrice = filters.minPrice === '' || filters.minPrice === undefined ? -Infinity : Number(filters.minPrice)
  const maxPrice = filters.maxPrice === '' || filters.maxPrice === undefined ? Infinity : Number(filters.maxPrice)

  const result = source.filter((property) => {
    const haystack = `${property.title} ${property.city} ${property.country} ${property.address}`.toLowerCase()
    if (query && !haystack.includes(query)) return false
    if (filters.listingType && filters.listingType !== 'all' && property.listingType !== filters.listingType) return false
    if (filters.category && property.category !== filters.category) return false
    if (property.price < minPrice || property.price > maxPrice) return false
    if (filters.bedrooms && property.bedrooms < Number(filters.bedrooms)) return false
    if (filters.bathrooms && property.bathrooms < Number(filters.bathrooms)) return false
    if (filters.minSize && property.size < Number(filters.minSize)) return false
    if (filters.verifiedOnly && !property.verified) return false
    const amenities = filters.amenities || []
    if (amenities.length && !amenities.every((amenity) => property.amenities.includes(amenity))) return false
    return true
  })

  if (filters.sort === 'price-asc') result.sort((a, b) => a.price - b.price)
  if (filters.sort === 'price-desc') result.sort((a, b) => b.price - a.price)
  if (!filters.sort || filters.sort === 'newest') {
    result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }

  return result
}

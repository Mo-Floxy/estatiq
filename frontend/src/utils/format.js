export function formatPrice(value, currency = 'USD') {
  if (value === undefined || value === null || Number.isNaN(Number(value))) return 'Price on request'

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value))
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(Number(value) || 0)
}

export function formatListingPrice(property) {
  const price = formatPrice(property.price, property.currency || 'USD')
  return property.listingType === 'rent' ? `${price} / month` : price
}

export function truncateText(text, length = 110) {
  if (!text) return ''
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text
}

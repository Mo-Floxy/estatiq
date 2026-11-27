import { useEffect, useMemo, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import { MapPin } from 'lucide-react'
import { formatListingPrice } from '../utils/format'
import 'mapbox-gl/dist/mapbox-gl.css'
import '../styles/map-tour.css'

// Mapbox expects [longitude, latitude]; the API seed stores latitude/longitude separately.
const DEFAULT_CENTER = [9.0765, 7.3986]
const DEFAULT_ZOOM = 2.4

function hasCoordinates(property) {
  return (
    property &&
    Number.isFinite(Number(property.latitude)) &&
    Number.isFinite(Number(property.longitude)) &&
    property.latitude !== '' &&
    property.longitude !== ''
  )
}

function locationLabel(property) {
  return [property.address, property.city, property.country].filter(Boolean).join(', ')
}

function createPopupContent(property) {
  const root = document.createElement('div')
  root.className = 'map-popup'

  const imageUrl = property.images?.[0]
  if (imageUrl) {
    const image = document.createElement('img')
    image.className = 'map-popup__image'
    image.src = imageUrl
    image.alt = property.title || 'Property'
    image.loading = 'lazy'
    image.onerror = () => image.remove()
    root.appendChild(image)
  }

  const body = document.createElement('div')
  body.className = 'map-popup__body'

  const title = document.createElement('a')
  title.className = 'map-popup__title'
  title.href = `/properties/${property.id}`
  title.textContent = property.title || 'View property'

  const location = document.createElement('p')
  location.className = 'map-popup__location'
  location.textContent = locationLabel(property) || 'Location on request'

  const price = document.createElement('span')
  price.className = 'map-popup__price'
  price.textContent = formatListingPrice(property)

  const link = document.createElement('a')
  link.className = 'map-popup__link'
  link.href = `/properties/${property.id}`
  link.textContent = 'View details →'

  body.append(title, location, price, link)
  root.appendChild(body)
  return root
}

export default function MapView({ properties = [], height = 560, onSelect }) {
  const token = (import.meta.env.VITE_MAPBOX_TOKEN || '').trim()
  const mapHeight = typeof height === 'number' ? `${height}px` : height
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const onSelectRef = useRef(onSelect)
  const [mapError, setMapError] = useState('')

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  const mappableProperties = useMemo(
    () => (Array.isArray(properties) ? properties.filter(hasCoordinates) : []),
    [properties],
  )

  const center = useMemo(() => {
    const first = mappableProperties[0]
    return first ? [Number(first.longitude), Number(first.latitude)] : DEFAULT_CENTER
  }, [mappableProperties])

  useEffect(() => {
    if (!token || !containerRef.current) return undefined

    setMapError('')
    mapboxgl.accessToken = token

    let map
    const markers = []

    try {
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: 'mapbox://styles/mapbox/light-v11',
        center,
        zoom: DEFAULT_ZOOM,
      })
      mapRef.current = map

      map.addControl(new mapboxgl.NavigationControl({ showCompass: true }), 'top-right')

      map.on('error', () => {
        setMapError(
          'Live map tiles could not be loaded. Check VITE_MAPBOX_TOKEN and your connection, or switch to Grid view.',
        )
      })

      mappableProperties.forEach((property) => {
        const marker = new mapboxgl.Marker({ color: '#C6A878' })
          .setLngLat([Number(property.longitude), Number(property.latitude)])
          .setPopup(
            new mapboxgl.Popup({ offset: 26, maxWidth: '280px' }).setDOMContent(
              createPopupContent(property),
            ),
          )
          .addTo(map)

        marker.getElement().addEventListener('click', () => onSelectRef.current?.(property))
        markers.push(marker)
      })
    } catch {
      setMapError('The interactive map could not be started. Please use Grid view instead.')
    }

    return () => {
      markers.forEach((marker) => marker.remove())
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [token, center, mappableProperties])

  if (!token) {
    return (
      <section
        className="map-view map-view--fallback"
        style={{ '--map-height': mapHeight }}
        aria-label="Interactive map unavailable"
      >
        <div className="map-view__fallback">
          <span className="map-view__fallback-icon"><MapPin size={28} /></span>
          <h3>An interactive map requires VITE_MAPBOX_TOKEN</h3>
          <p>
            Add your Mapbox public token to <code>.env</code> to plot the listings here. No
            placeholder map is shown — until then, every property stays fully browsable in Grid view.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="map-view" style={{ '--map-height': mapHeight }} aria-label="Interactive property map">
      <div ref={containerRef} className="map-view__canvas" />

      {mapError && (
        <div className="map-view__error" role="status">
          <MapPin size={15} /> {mapError}
        </div>
      )}

      <div className="map-view__legend">
        <MapPin size={14} />
        <span>
          {mappableProperties.length}{' '}
          {mappableProperties.length === 1 ? 'listing' : 'listings'} with coordinates
        </span>
      </div>
    </section>
  )
}

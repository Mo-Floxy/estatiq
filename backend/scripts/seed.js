/**
 * Idempotent demo seed for ESTATIQ.
 *
 * Run ONLY after sql/schema.sql has been imported. All rows use fixed IDs and
 * the script deletes old demo data first, so it can be run repeatedly.
 *
 * WARNING: this script replaces the contents of the tables it seeds.
 * All listings below are clearly-labelled SAMPLE / DEMO data.
 */
import bcrypt from 'bcrypt'
import { env } from '../config/env.js'
import { closePool, pool } from '../config/db.js'

const photo = (id, width = 1400) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=85`

const categories = [
  {
    id: 'luxury-houses',
    name: 'Luxury Houses',
    icon: 'Home',
    image: photo('1600585154340-be6161a56a0c', 900),
    description: 'Architecturally significant residences.',
  },
  {
    id: 'apartments',
    name: 'Apartments',
    icon: 'Building2',
    image: photo('1600607687939-ce8a6c25118c', 900),
    description: 'Elevated city living, thoughtfully designed.',
  },
  {
    id: 'penthouses',
    name: 'Penthouses',
    icon: 'Crown',
    image: photo('1613490493576-7fde63acd811', 900),
    description: 'The very best views, above it all.',
  },
  {
    id: 'villas',
    name: 'Villas',
    icon: 'Palmtree',
    image: photo('1600047509807-ba8f99d2cdde', 900),
    description: 'Private sanctuaries with generous space.',
  },
  {
    id: 'land',
    name: 'Land',
    icon: 'Trees',
    image: photo('1501854140801-50d01698950b', 900),
    description: 'Rare parcels for your next vision.',
  },
  {
    id: 'commercial',
    name: 'Commercial',
    icon: 'BriefcaseBusiness',
    image: photo('1494526585095-c41746248156', 900),
    description: 'Spaces that work as beautifully as they look.',
  },
]

const agents = [
  {
    id: 'agent-1',
    user_id: 'usr-agent',
    name: 'Adrienne Cole',
    title: 'Senior Property Advisor',
    location: 'Lagos, Nigeria',
    experience: 14,
    phone: '+234 801 234 5678',
    email: 'agent@estatiq.local',
    image: photo('1494526585095-c41746248156', 600),
    bio: 'Adrienne specialises in prime Lagos island residences and off-plan investment opportunities, with a decade of experience guiding international buyers.',
  },
  {
    id: 'agent-2',
    user_id: null,
    name: 'Marcus Bennett',
    title: 'Luxury Estates Director',
    location: 'Abuja, Nigeria',
    experience: 18,
    phone: '+234 802 345 6789',
    email: 'marcus.bennett@estatiq.demo',
    image: photo('1502672260266-1c1ef2d93688', 600),
    bio: 'Marcus leads the ESTATIQ estate portfolio, matching discerning clients with architecturally significant homes and rare land parcels.',
  },
  {
    id: 'agent-3',
    user_id: null,
    name: 'Layla Haddad',
    title: 'International Property Consultant',
    location: 'Dubai, UAE',
    experience: 11,
    phone: '+971 50 123 4567',
    email: 'layla.haddad@estatiq.demo',
    image: photo('1484154218962-a197022b5858', 600),
    bio: 'Layla brings deep knowledge of Dubai waterfront and skyline markets, from penthouses to bespoke villa communities.',
  },
  {
    id: 'agent-4',
    user_id: null,
    name: 'Julian Whitmore',
    title: 'Residential Partner',
    location: 'London, United Kingdom',
    experience: 16,
    phone: '+44 20 7946 0123',
    email: 'julian.whitmore@estatiq.demo',
    image: photo('1449844908441-8829872d2607', 600),
    bio: 'Julian advises on period townhouses, contemporary houses and unique central London addresses.',
  },
]

const users = [
  { id: 'usr-admin', name: 'ESTATIQ Administrator', email: 'admin@estatiq.local', password: 'Admin123!', role: 'admin' },
  { id: 'usr-agent', name: 'Adrienne Cole', email: 'agent@estatiq.local', password: 'Agent123!', role: 'agent' },
  { id: 'usr-user', name: 'Demo Explorer', email: 'user@estatiq.local', password: 'User123!', role: 'user' },
]

// 12 clearly-labelled demo properties mirroring the Phase 1 frontend seed data.
const properties = [
  {
    id: 'est-001',
    title: 'The Azure Residence',
    city: 'Lagos',
    country: 'Nigeria',
    address: '14 Adeola Odeku Street, Victoria Island, Lagos',
    price: 980000,
    listingType: 'buy',
    category: 'apartments',
    propertyType: 'Luxury Apartment',
    bedrooms: 3,
    bathrooms: 3,
    size: 2450,
    featured: true,
    createdAt: '2026-10-18T09:00:00Z',
    images: [
      photo('1600607687939-ce8a6c25118c'),
      photo('1600607687920-4e2a09cf159d'),
      photo('1600566753086-00f18fb6b3ea'),
      photo('1600210492486-724fe5c67fb0'),
    ],
    description:
      'A refined island residence where floor-to-ceiling glazing, warm stone and quiet detailing create an exceptional sense of calm. Designed for entertaining, the open-plan living area opens onto a private terrace with sunset views over Victoria Island.',
    amenities: ['24/7 Security', 'Swimming Pool', 'Fitness Centre', 'Concierge', 'Private Parking', 'Smart Home'],
    features: ['Private terrace', 'Italian kitchen', 'Floor-to-ceiling windows', 'Dedicated parking'],
    agentId: 'agent-1',
    latitude: 6.4302,
    longitude: 3.4211,
  },
  {
    id: 'est-002',
    title: 'Villa Solstice',
    city: 'Abuja',
    country: 'Nigeria',
    address: 'Plot 22 Maitama District, Abuja',
    price: 1850000,
    listingType: 'buy',
    category: 'villas',
    propertyType: 'Modern Villa',
    bedrooms: 5,
    bathrooms: 6,
    size: 5200,
    featured: true,
    createdAt: '2026-10-22T11:30:00Z',
    images: [
      photo('1600585154340-be6161a56a0c'),
      photo('1600585154526-990dced4db0d'),
      photo('1600047509807-ba8f99d2cdde'),
      photo('1600607688969-a5bfcd646154'),
    ],
    description:
      'Set within a landscaped private compound, Villa Solstice pairs sculptural architecture with effortless livability. Double-height interiors, a travelled stone kitchen and a shaded courtyard make this an exceptional family residence.',
    amenities: ['24/7 Security', 'Swimming Pool', 'Garden', 'Private Parking', 'Smart Home', 'Elevator'],
    features: ['Double-height living room', 'Landscaped courtyard', 'Home cinema', 'Staff quarters'],
    agentId: 'agent-2',
    latitude: 9.0765,
    longitude: 7.3986,
  },
  {
    id: 'est-003',
    title: 'Skyline Penthouse Dubai',
    city: 'Dubai',
    country: 'United Arab Emirates',
    address: 'Burj Vista, Downtown Dubai',
    price: 6400000,
    listingType: 'buy',
    category: 'penthouses',
    propertyType: 'Penthouse',
    bedrooms: 4,
    bathrooms: 5,
    size: 6800,
    featured: true,
    createdAt: '2026-11-02T14:15:00Z',
    images: [
      photo('1613490493576-7fde63acd811'),
      photo('1613977257363-707ba9348227'),
      photo('1600607687644-c7171b42498f'),
      photo('1600573472550-8090b5e0745e'),
    ],
    description:
      'A full-floor penthouse with uninterrupted views of the Burj Khalifa and the Dubai skyline. Bespoke interiors, a private plunge pool and a wraparound terrace define this rare downtown offering.',
    amenities: ['24/7 Security', 'Concierge', 'Swimming Pool', 'Fitness Centre', 'Private Parking', 'Smart Home', 'Elevator'],
    features: ['Private plunge pool', 'Wraparound terrace', 'Bespoke joinery', 'Dedicated lift access'],
    agentId: 'agent-3',
    latitude: 25.1972,
    longitude: 55.2744,
  },
  {
    id: 'est-004',
    title: 'Kensington Townhouse',
    city: 'London',
    country: 'United Kingdom',
    address: 'Courtfield Gardens, South Kensington, London',
    price: 3200000,
    listingType: 'buy',
    category: 'luxury-houses',
    propertyType: 'Contemporary House',
    bedrooms: 4,
    bathrooms: 3,
    size: 3100,
    featured: false,
    createdAt: '2026-09-12T08:45:00Z',
    images: [
      photo('1600596542815-ffad4c1539a9'),
      photo('1600585152915-d208bec867a1'),
      photo('1600566752355-35792bedcfea'),
      photo('1600566753190-17f0baa2a6c3'),
    ],
    description:
      'A beautifully reimagined townhouse on one of South Kensington garden squares. Original period detailing sits alongside a contemporary lower ground floor, private garden and refined entertaining spaces.',
    amenities: ['Garden', 'Private Parking', 'Smart Home', 'Concierge'],
    features: ['Private garden', 'Period features', 'Open-plan kitchen', 'Study'],
    agentId: 'agent-4',
    latitude: 51.4942,
    longitude: -0.1743,
  },
  {
    id: 'est-005',
    title: 'Ikoyi Garden Apartment',
    city: 'Lagos',
    country: 'Nigeria',
    address: 'Gerrard Road, Ikoyi, Lagos',
    price: 8500,
    listingType: 'rent',
    category: 'apartments',
    propertyType: 'Furnished Apartment',
    bedrooms: 2,
    bathrooms: 2,
    size: 1650,
    featured: false,
    createdAt: '2026-08-29T10:20:00Z',
    images: [
      photo('1600607687920-4e2a09cf159d'),
      photo('1600566753086-00f18fb6b3ea'),
      photo('1600210492486-724fe5c67fb0'),
      photo('1600607687939-ce8a6c25118c'),
    ],
    description:
      'A fully furnished two-bedroom apartment in the heart of Ikoyi, with serene garden outlooks, generous proportions and access to a residents pool and gym.',
    amenities: ['24/7 Security', 'Fitness Centre', 'Swimming Pool', 'Private Parking', 'Garden'],
    features: ['Fully furnished', 'Garden facing', 'Residents pool', 'In-unit laundry'],
    agentId: 'agent-1',
    latitude: 6.4431,
    longitude: 3.4271,
  },
  {
    id: 'est-006',
    title: 'Maitama Executive Villa',
    city: 'Abuja',
    country: 'Nigeria',
    address: 'Plot 8 Maitama Close, Abuja',
    price: 14000,
    listingType: 'rent',
    category: 'villas',
    propertyType: 'Executive Villa',
    bedrooms: 5,
    bathrooms: 5,
    size: 4800,
    featured: false,
    createdAt: '2026-07-16T13:05:00Z',
    images: [
      photo('1600585154526-990dced4db0d'),
      photo('1600047509807-ba8f99d2cdde'),
      photo('1600607688969-a5bfcd646154'),
      photo('1600585154340-be6161a56a0c'),
    ],
    description:
      'An exceptional rental villa in Abuja most sought-after district, offering a grand reception hall, private study, mature gardens and a resort-style pool.',
    amenities: ['24/7 Security', 'Swimming Pool', 'Garden', 'Private Parking', 'Elevator', 'Coworking Lounge'],
    features: ['Grand reception', 'Private study', 'Resort-style pool', 'Mature gardens'],
    agentId: 'agent-2',
    latitude: 9.0801,
    longitude: 7.4045,
  },
  {
    id: 'est-007',
    title: 'Marina Skyline Loft',
    city: 'Dubai',
    country: 'United Arab Emirates',
    address: 'Dubai Marina, Dubai',
    price: 1240000,
    listingType: 'buy',
    category: 'apartments',
    propertyType: 'Loft Apartment',
    bedrooms: 2,
    bathrooms: 3,
    size: 1900,
    featured: false,
    createdAt: '2026-06-24T16:40:00Z',
    images: [
      photo('1613977257363-707ba9348227'),
      photo('1600607687644-c7171b42498f'),
      photo('1600573472550-8090b5e0745e'),
      photo('1613490493576-7fde63acd811'),
    ],
    description:
      'A double-height marina loft with sweeping water views, sculptural stair detailing and a private balcony positioned for the evening light.',
    amenities: ['24/7 Security', 'Concierge', 'Fitness Centre', 'Swimming Pool', 'Private Parking', 'Smart Home'],
    features: ['Double-height ceiling', 'Marina view', 'Private balcony', 'Designer Kitchen'],
    agentId: 'agent-3',
    latitude: 25.0805,
    longitude: 55.1403,
  },
  {
    id: 'est-008',
    title: 'Mayfair Sky Residence',
    city: 'London',
    country: 'United Kingdom',
    address: 'One Park Lane, Mayfair, London',
    price: 5750000,
    listingType: 'buy',
    category: 'penthouses',
    propertyType: 'Penthouse',
    bedrooms: 3,
    bathrooms: 4,
    size: 4200,
    featured: false,
    createdAt: '2026-05-09T09:10:00Z',
    images: [
      photo('1600585152915-d208bec867a1'),
      photo('1600566752355-35792bedcfea'),
      photo('1600596542815-ffad4c1539a9'),
      photo('1600566753190-17f0baa2a6c3'),
    ],
    description:
      'A lateral penthouse above Mayfair with private lift access, a formal dining room and panoramic views across the capital most recognisable landmarks.',
    amenities: ['24/7 Security', 'Concierge', 'Fitness Centre', 'Private Parking', 'Smart Home', 'Elevator'],
    features: ['Private lift', 'Panoramic views', 'Formal dining', 'Staff accommodation'],
    agentId: 'agent-4',
    latitude: 51.5074,
    longitude: -0.1526,
  },
  {
    id: 'est-009',
    title: 'Lagos Prime Parcel',
    city: 'Lagos',
    country: 'Nigeria',
    address: 'Chesterfield Close, Ikoyi, Lagos',
    price: 420000,
    listingType: 'buy',
    category: 'land',
    propertyType: 'Residential Land',
    bedrooms: 0,
    bathrooms: 0,
    size: 12000,
    featured: false,
    createdAt: '2026-04-21T12:00:00Z',
    images: [
      photo('1501854140801-50d01698950b'),
      photo('1470071459604-3b5ec3a7fe05'),
      photo('1523217582562-09d0def993a6'),
    ],
    description:
      'A rare freehold parcel in one of Ikoyi most established residential enclaves, ready for a bespoke architectural project.',
    amenities: ['24/7 Security'],
    features: ['Freehold title', 'Corner parcel', 'Established neighbourhood', 'Development ready'],
    agentId: 'agent-1',
    latitude: 6.4472,
    longitude: 3.4298,
  },
  {
    id: 'est-010',
    title: 'Abuja Commercial House',
    city: 'Abuja',
    country: 'Nigeria',
    address: 'Plot 17 Wuse II District, Abuja',
    price: 2900000,
    listingType: 'buy',
    category: 'commercial',
    propertyType: 'Commercial Property',
    bedrooms: 0,
    bathrooms: 6,
    size: 18000,
    featured: false,
    createdAt: '2026-03-14T15:35:00Z',
    images: [
      photo('1494526585095-c41746248156'),
      photo('1480714378408-67cf0d13bc1b'),
      photo('1449824913935-59a10b8d2000'),
    ],
    description:
      'A substantial commercial building in Wuse II with flexible floorplates, ample parking and strong transport links, ideal for a flagship office or mixed-use conversion.',
    amenities: ['24/7 Security', 'Private Parking', 'Elevator', 'Coworking Lounge'],
    features: ['Flexible floorplates', 'Ample parking', 'Central location', 'Mixed-use potential'],
    agentId: 'agent-2',
    latitude: 9.0603,
    longitude: 7.4751,
  },
  {
    id: 'est-011',
    title: 'Hampstead Garden House',
    city: 'London',
    country: 'United Kingdom',
    address: 'Heath Street, Hampstead, London',
    price: 12000,
    listingType: 'rent',
    category: 'luxury-houses',
    propertyType: 'Garden House',
    bedrooms: 4,
    bathrooms: 3,
    size: 2900,
    featured: false,
    createdAt: '2026-02-27T10:55:00Z',
    images: [
      photo('1600566752355-35792bedcfea'),
      photo('1600566753190-17f0baa2a6c3'),
      photo('1600585152915-d208bec867a1'),
      photo('1600596542815-ffad4c1539a9'),
    ],
    description:
      'A calm, light-filled family home moments from Hampstead Heath, with a landscaped garden, open kitchen and beautifully proportioned reception rooms.',
    amenities: ['Garden', 'Private Parking', 'Fitness Centre', 'Smart Home'],
    features: ['Landscaped garden', 'Near Hampstead Heath', 'Open kitchen', 'Family friendly'],
    agentId: 'agent-4',
    latitude: 51.5561,
    longitude: -0.1792,
  },
  {
    id: 'est-012',
    title: 'Palm Jumeirah Villa',
    city: 'Dubai',
    country: 'United Arab Emirates',
    address: 'Palm Jumeirah, Dubai',
    price: 8900000,
    listingType: 'buy',
    category: 'villas',
    propertyType: 'Signature Villa',
    bedrooms: 6,
    bathrooms: 7,
    size: 9400,
    featured: false,
    createdAt: '2026-01-19T17:25:00Z',
    images: [
      photo('1600047509807-ba8f99d2cdde'),
      photo('1600585154340-be6161a56a0c'),
      photo('1600607688969-a5bfcd646154'),
      photo('1600585154526-990dced4db0d'),
    ],
    description:
      'A signature waterfront villa with a private beach, sweeping sea views and resort-grade entertaining spaces across three beautifully finished levels.',
    amenities: ['24/7 Security', 'Swimming Pool', 'Ocean View', 'Concierge', 'Private Parking', 'Smart Home', 'Garden'],
    features: ['Private beach', 'Infinity pool', 'Sea views', 'Dedicated staff suite'],
    agentId: 'agent-3',
    latitude: 25.1124,
    longitude: 55.139,
  },
]

const REQUIRED_TABLES = [
  'property_categories',
  'users',
  'agents',
  'properties',
  'property_images',
  'property_amenities',
  'favorites',
  'property_comparisons',
  'inquiries',
  'viewing_appointments',
]

const PROPERTY_COLUMNS = [
  'id', 'title', 'description', 'price', 'currency', 'listing_type', 'category_id',
  'property_type', 'address', 'city', 'country', 'state', 'bedrooms', 'bathrooms',
  'size', 'latitude', 'longitude', 'features', 'panoramas', 'agent_id', 'status',
  'approval_status', 'featured', 'verified', 'demo', 'created_at',
]

async function assertSchema() {
  const placeholders = REQUIRED_TABLES.map(() => '?').join(', ')
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS total FROM information_schema.tables
     WHERE table_schema = ? AND table_name IN (${placeholders})`,
    [env.db.database, ...REQUIRED_TABLES],
  )
  if (Number(rows[0].total) !== REQUIRED_TABLES.length) {
    throw new Error(
      'The ESTATIQ schema is missing tables. Import sql/schema.sql into the database first ' +
        `(DB_NAME=${env.db.database}).`,
    )
  }
}

async function clearTables() {
  // DELETE (not TRUNCATE) is used because child tables have foreign keys.
  for (const table of [
    'property_images',
    'property_amenities',
    'favorites',
    'property_comparisons',
    'inquiries',
    'viewing_appointments',
    'properties',
    'agents',
    'users',
    'property_categories',
  ]) {
    await pool.query(`DELETE FROM \`${table}\``)
  }
}

async function seedCategories() {
  for (const category of categories) {
    await pool.query(
      `INSERT INTO property_categories (id, slug, name, icon, image, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [category.id, category.id, category.name, category.icon, category.image, category.description],
    )
  }
}

async function seedUsers() {
  for (const user of users) {
    const passwordHash = await bcrypt.hash(user.password, 10)
    await pool.query(
      `INSERT INTO users (id, name, email, password_hash, role, phone, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [user.id, user.name, user.email, passwordHash, user.role, ''],
    )
  }
}

async function seedAgents() {
  for (const agent of agents) {
    await pool.query(
      `INSERT INTO agents (id, user_id, name, title, location, experience, phone, email, image, bio, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        agent.id,
        agent.user_id,
        agent.name,
        agent.title,
        agent.location,
        agent.experience,
        agent.phone,
        agent.email,
        agent.image,
        agent.bio,
      ],
    )
  }
}

async function seedProperties() {
  const placeholders = PROPERTY_COLUMNS.map(() => '?').join(', ')
  const quotedColumns = PROPERTY_COLUMNS.map((column) => `\`${column}\``).join(', ')

  for (const property of properties) {
    const values = [
      property.id,
      property.title,
      property.description,
      property.price,
      'USD',
      property.listingType,
      property.category,
      property.propertyType,
      property.address,
      property.city,
      property.country,
      '',
      property.bedrooms,
      property.bathrooms,
      property.size,
      property.latitude,
      property.longitude,
      JSON.stringify(property.features),
      JSON.stringify([]),
      property.agentId,
      'published',
      'approved',
      property.featured ? 1 : 0,
      0, // verified: demo listings are NOT presented as real-world verified
      1, // demo: clearly-labelled sample data
      property.createdAt.replace('T', ' ').replace('Z', ''),
    ]
    await pool.query(
      `INSERT INTO properties (${quotedColumns}) VALUES (${placeholders})`,
      values,
    )

    for (let index = 0; index < property.images.length; index += 1) {
      await pool.query(
        `INSERT INTO property_images (property_id, url, alt_text, is_primary, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
        [property.id, property.images[index], `${property.title} - image ${index + 1}`, index === 0 ? 1 : 0, index],
      )
    }

    for (const amenity of property.amenities) {
      await pool.query(
        'INSERT INTO property_amenities (property_id, amenity) VALUES (?, ?)',
        [property.id, amenity],
      )
    }
  }
}

async function main() {
  try {
    await assertSchema()
    await clearTables()
    await seedCategories()
    await seedUsers()
    await seedAgents()
    await seedProperties()

    console.log('[ESTATIQ] Demo seed complete.')
    console.log('[ESTATIQ] 6 categories, 3 users, 4 agents, 12 demo properties inserted.')
    console.log('[ESTATIQ] Demo accounts (change these before any real deployment):')
    for (const user of users) {
      console.log(`           ${user.role.padEnd(5)} ${user.email} / ${user.password}`)
    }
    console.log('[ESTATIQ] All listings are demo data: published, approved, verified = false.')
  } catch (error) {
    console.error(`[ESTATIQ] Seed failed: ${error.message}`)
    process.exitCode = 1
  } finally {
    await closePool()
  }
}

main()

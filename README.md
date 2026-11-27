# ESTATIQ

**Find Your Space. Experience the Extraordinary.**

A premium real estate discovery platform being built in phases as a React/Vite frontend with an Express/MySQL backend.

> **Development status: Phase 1 complete.** All listings, agents, prices and images currently shown are **sample demo data**. None are verified real-world properties.

---

## Current structure

```
estatiq/
└── frontend/
    ├── public/                 # favicon and static assets
    ├── src/
    │   ├── components/         # reusable UI (Navbar, Footer, PropertyCard, SearchBar...)
    │   ├── context/            # Auth, Favorites, Comparison, Toast providers
    │   ├── data/seed.js        # clearly-labelled Phase 1 demo data
    │   ├── layouts/            # PublicLayout
    │   ├── pages/              # Home, Properties, PropertyDetails, Auth, Dashboard...
    │   ├── styles/global.css   # design system + responsive styles
    │   ├── utils/format.js     # formatting helpers
    │   ├── App.jsx             # routes
    │   └── main.jsx            # app bootstrap
    ├── index.html
    ├── vite.config.js
    └── package.json
```

The backend will be added in Phase 3 under `estatiq/backend/`.

---

## Running the frontend

```bash
cd estatiq/frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

Production build:

```bash
npm run build
npm run preview
```

---

## What works in Phase 1

- Sticky, responsive navigation with a mobile menu and working links.
- Cinematic homepage hero with the requested headline and supporting copy.
- Functional hero search that passes criteria to the discovery page.
- Featured properties, categories, reasons to choose ESTATIQ, featured locations and CTA sections.
- Property discovery page with working location, listing type, category, price, bedroom, bathroom, size, amenity, verification and sort filters. Load More is functional.
- Dynamic property detail pages with image gallery, fullscreen viewer, amenities, agent panel, inquiry and viewing forms, and a clear “Virtual Tour Coming Soon” state when no true 360° panorama exists.
- Local favorites and up-to-three-property comparison, persisted in browser storage.
- Demo authentication (salted + hashed local accounts) with protected dashboard route.
- Agent profiles, About, Contact, property submission form that saves pending submissions locally, comparison table, legal pages and 404 page.
- Loading/empty states and client-side validation throughout.

Phase 1 deliberately uses local storage and seed data so the entire frontend is usable before the API exists. These adapters are isolated in `src/context/` and `src/data/` so Phase 3/4 can replace them with REST calls without rewriting the UI.

---

## Remaining phases

- **Phase 2:** Polish discovery, gallery and detail-page interactions based on feedback.
- **Phase 3:** Express REST API, MySQL schema, seed scripts and API integration replacing demo data.
- **Phase 4:** JWT authentication, bcrypt, backend-protected favorites, inquiries and appointments.
- **Phase 5:** Agent/admin property submission workflow, admin dashboard and role-based authorization.
- **Phase 6:** Mapbox/Google Maps integration, real 360° panorama viewer and comparison API support.
- **Phase 7:** End-to-end testing, accessibility/performance tuning and deployment preparation.

---

## Deployment (Vercel)

The repo deploys as a single Vercel project:

- `frontend/` is built by Vite into `frontend/dist` (static site + SPA fallback).
- `api/[...path].js` hands every `/api/*` request to the Express app in `backend/app.js`, which runs as one Vercel Function.
- `/uploads/*` is rewritten through the same function. Uploads use `/tmp/estatiq-uploads`, which is writable but **ephemeral** — files disappear when the function instance is recycled.

Required Vercel environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `UPLOAD_DIR`.

> **Current deployment state:** the DB values are placeholders pointing at `127.0.0.1`, so the frontend runs on its clearly-labelled demo data and API data routes return errors. To switch the site to live API data, set real external MySQL values in Vercel, import `backend/sql/schema.sql` + `backend/scripts/seed.js`, then set `VITE_API_URL=/api` and redeploy.

Useful commands:

```bash
npx vercel --prod          # deploy current folder to production
npx vercel env ls          # inspect environment variables
npx vercel logs <url>      # inspect runtime logs
```

---

## Design tokens

| Token | Colour |
| --- | --- |
| Obsidian Black | `#111318` |
| Champagne Gold | `#C6A878` |
| Warm Ivory | `#F5F2EC` |
| Slate Grey | `#777B80` |
| Forest Green | `#343B36` |

Typography: Cormorant Garamond (display) and Manrope (interface).

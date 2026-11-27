# ESTATIQ API (backend)

Node.js + Express + MySQL REST API for ESTATIQ. ESM modules, JWT authentication,
bcrypt password hashing, parameterized SQL only.

> All seeded listings are **clearly-labelled demo data** (published and approved for
> browsing, but `verified = false`). Approval controls public visibility; `verified`
> means a real-world review has taken place.

---

## Requirements

- Node.js 18 or newer
- MySQL 8.0 recommended (5.7+ works for JSON columns)

## Setup

```bash
cd estatiq/backend
npm install
cp .env.example .env
# Edit .env: set DB_PASSWORD and a long random JWT_SECRET
```

Create the database and import the schema:

```bash
mysql -u root -p -e "CREATE DATABASE estatiq CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p estatiq < sql/schema.sql
```

Seed the demo data (idempotent — safe to re-run; it replaces seeded tables):

```bash
npm run seed
```

Start the API:

```bash
npm run dev    # node --watch, restarts on changes
npm start      # production-style start
```

The server tests the MySQL connection before listening. On failure it logs a clear
message and exits instead of starting a broken API.

### Demo accounts created by the seed

| Role  | Email                 | Password    |
| ----- | --------------------- | ----------- |
| admin | admin@estatiq.local   | `Admin123!` |
| agent | agent@estatiq.local   | `Agent123!` |
| user  | user@estatiq.local    | `User123!`  |

Change or remove these accounts before a real deployment.

### Environment variables

| Variable        | Purpose                                             |
| --------------- | --------------------------------------------------- |
| `PORT`          | HTTP port (default 5000)                            |
| `DB_HOST`       | MySQL host                                          |
| `DB_PORT`       | MySQL port                                          |
| `DB_USER`       | MySQL user                                          |
| `DB_PASSWORD`   | MySQL password                                      |
| `DB_NAME`       | Database name                                       |
| `JWT_SECRET`    | Signing secret — must be long and random            |
| `JWT_EXPIRES_IN`| Token lifetime, e.g. `7d`, `12h`                     |
| `CORS_ORIGIN`   | Allowed browser origin(s), comma-separated          |
| `UPLOAD_DIR`    | Upload directory, relative to `backend/`            |

---

## Response format

Success:

```json
{ "success": true, "data": { }, "meta": { } }
```

Failure:

```json
{ "success": false, "error": { "message": "…", "details": [{ "field": "email", "message": "…" }] } }
```

List endpoints return `data` as an array and pagination/context in `meta`.
Auth endpoints return `data: { token, user }`. Send the token as
`Authorization: Bearer <token>`.

Status codes: `400` validation, `401` unauthenticated/invalid token, `403` wrong role,
`404` missing/invisible resource, `409` duplicate or comparison limit, `500` unexpected.

---

## Endpoints (all under `/api`)

| Method | Path | Access | Notes |
| ------ | ---- | ------ | ----- |
| GET | `/health` | public | Liveness check |
| POST | `/auth/register` | public | Role is always `user` |
| POST | `/auth/login` | public | Returns JWT + user |
| GET | `/auth/me` | auth | Current account |
| PUT | `/auth/profile` | auth | `name`, `phone` |
| PUT | `/auth/password` | auth | `currentPassword`, `newPassword`, `confirmPassword` |
| GET | `/properties` | public | Filters + pagination, optional token shows own pending listings |
| GET | `/properties/:id` | public | Images, amenities, agent, similar listings |
| POST | `/properties` | agent/admin | Always created `pending_approval`, `demo=false` |
| PUT | `/properties/:id` | owner agent/admin | Agent edits trigger re-approval |
| DELETE | `/properties/:id` | owner agent/admin | — |
| PATCH | `/properties/:id/approval` | admin | `{ "decision": "approve"|"reject", "reason"? }` |
| PATCH | `/properties/:id/featured` | admin | `{ "featured": true|false }` |
| GET | `/categories` | public | Category slugs match frontend seed |
| GET | `/locations` | public | Derived from published listings |
| GET | `/agents` | public | Search + pagination |
| GET | `/agents/:id` | public | Agent profile + published listings |
| POST | `/agents` | admin | Optional login: send `email` **and** `password` |
| PUT | `/agents/:id` | admin or self | Profile fields |
| DELETE | `/agents/:id` | admin | Unassigns/archives their listings, downgrades linked login |
| GET | `/favorites` | auth | Saved properties |
| POST | `/favorites/:propertyId` | auth | Also `POST /properties/:propertyId/favorite` |
| DELETE | `/favorites/:propertyId` | auth | — |
| GET | `/comparison` | auth | Up to 3 properties |
| POST | `/comparison/:propertyId` | auth | `409` at 3 items |
| DELETE | `/comparison/:propertyId` | auth | — |
| DELETE | `/comparison` | auth | Clear all |
| POST | `/inquiries` | public | `propertyId`, `agentId?`, `name`, `email`, `subject?`, `message` |
| GET | `/inquiries` | auth | Own (including by email) for users; all for admin/agent |
| PATCH | `/inquiries/:id/status` | admin/agent | `pending|contacted|resolved|closed` |
| POST | `/appointments` | public | `propertyId`, `name`, `email`, `date` (YYYY-MM-DD), `time` (HH:mm) |
| GET | `/appointments` | auth | Own for users; all for admin/agent |
| PATCH | `/appointments/:id/status` | admin/agent | `pending|confirmed|completed|cancelled` |
| GET | `/admin/stats` | admin | Counts + 5 recent inquiries |
| GET | `/admin/users` | admin | Search + pagination |
| PATCH | `/admin/users/:id/role` | admin | `user|agent|admin` |
| DELETE | `/admin/users/:id` | admin | Cannot delete self |
| GET | `/admin/properties/pending` | admin | Pending approval queue |
| GET | `/admin/inquiries` | admin | All inquiries |
| POST | `/upload` | agent/admin | Multipart `images` (or `image`), max 10 files, 5 MB each |

### Property filters (`GET /api/properties`)

`location`, `listingType` (`all|buy|rent`), `category` (slug), `minPrice`, `maxPrice`,
`bedrooms`, `bathrooms`, `minSize`, `amenities` (comma-separated, AND semantics),
`verifiedOnly`, `featured`, `sort` (`newest|price-asc|price-desc|featured`), `agentId`,
`status` (admin/agent only).

Pagination: `?page=2&limit=9`, or `?loadMore=18` which returns the first N items
(no offset) to support the frontend's incremental "Load More" pattern. `meta` contains
`page`, `limit`, `total`, `totalPages`, `hasMore`.

### Uploads

`POST /api/upload` with multipart form field `images` (multiple) or `image` (single).
Allowed MIME types: JPEG, PNG, WebP, AVIF. Files are saved under `UPLOAD_DIR` with
generated safe names and served at `/uploads/<filename>`. Response:

```json
{
  "success": true,
  "data": {
    "urls": ["/uploads/1730000000000-uuid.jpg"],
    "files": [{ "url": "/uploads/…", "filename": "…", "originalName": "…", "mimetype": "image/jpeg", "size": 12345 }]
  }
}
```

Pass the returned URLs in the `images` array when creating or updating a property.

---

## Notes / deviations from the original spec

- Public visibility requires **both** `status = 'published'` and
  `approval_status = 'approved'`. Owners and admins can see their own pending/rejected
  listings. `verified` remains false for demo listings and for all new submissions.
- `status` and `approval_status` are separate columns so approval can be audited and
  re-approval can be triggered by agent edits without losing the previous status.
- Agent edits to a published/rejected listing reset it to `pending_approval` and return
  `meta.reapprovalRequired = true`.
- `GET /agents/:id` returns `{ ...agent, properties: [...] }` rather than a nested
  `agent` key, matching the shape already used by the frontend seed data.
- Categories expose `id` equal to their slug so existing frontend category values work.
- `GET /locations` is derived from distinct cities of published properties, with an
  honest generated description instead of a separate static locations table.
- `POST /agents` optionally creates a login when both `email` and `password` are given.
- Public enquiry/appointment forms accept an optional token to link submissions to a
  user; anonymous submissions are also matched to a signed-in user by email.
- No `sql/seed.sql` is needed: `scripts/seed.js` is the idempotent seeder.

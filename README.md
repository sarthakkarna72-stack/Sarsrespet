# FieldOS Platform

The multi-tenant SaaS operating system for local service businesses.

## Architecture

```
platform/
├── packages/
│   ├── shared/     # Shared TypeScript types, Zod schemas, constants
│   ├── api/        # Hono API server (REST, auth, multi-tenant)
│   └── web/        # React + Vite frontend (dark theme)
├── package.json    # npm workspaces root
└── README.md
```

### Tech Stack

- **Language:** TypeScript end-to-end
- **Frontend:** React 19, React Router 7, Tailwind CSS 4, Vite 6
- **Backend:** Hono (lightweight Node.js framework)
- **Database:** SQLite via better-sqlite3 + Drizzle ORM (swap to PostgreSQL by changing dialect + driver)
- **Auth:** JWT (jsonwebtoken) + bcryptjs
- **Validation:** Zod

### Multi-Tenant Design

Every table includes a `tenantId` column. All API requests are tenant-scoped via JWT-based auth middleware. A user's JWT contains their `tenantId`, and every query is filtered by it. Each business gets an isolated workspace — users in one tenant cannot see data from another.

## Quick Start

### Prerequisites
- Node.js 22+ (or Bun)
- npm 10+

### Setup

```bash
# Install all dependencies
npm install

# Run database migrations (creates tables)
npm run db:migrate

# Start both API and frontend dev servers
npm run dev
```

This starts:
- **API** at http://localhost:3001
- **Web** at http://localhost:5173 (proxies `/api` to the API server)

### Individual commands

```bash
# API only
npm run dev:api

# Frontend only
npm run dev:web

# Build everything
npm run build
```

## API Endpoints

All endpoints except `/api/auth/*` require `Authorization: Bearer <token>` header.

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/signup` | Create tenant + admin user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user |

### Customers
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/customers` | List (paginated, searchable) |
| POST | `/api/customers` | Create customer |

### Leads
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/leads` | List (paginated, filterable) |
| POST | `/api/leads` | Create lead |
| PATCH | `/api/leads/:id` | Update status/priority/assignee |

### Jobs
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/jobs` | List (paginated, filterable) |
| POST | `/api/jobs` | Create job |

### Dashboard
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/dashboard/stats` | Aggregate stats |

## Database

For development, SQLite is used (stored at `packages/api/data/fieldos.db`). The Drizzle schema lives at `packages/api/src/db/schema.ts`.

To swap to PostgreSQL later:
1. Change `drizzle.config.ts` dialect to `postgresql`
2. Swap `better-sqlite3` for `pg` in db/index.ts
3. Update connection string

## Design System

The dark theme CSS variables are shared from the marketing site's design tokens:
- Surface colors: `surface-0` through `surface-4` (dark navy/purple)
- Accent: `accent` / `accent-bright` / `accent-muted` (indigo)
- Text: `text-primary` / `text-secondary` / `text-muted`
- Border: `border`
- Status: `success` / `warning` / `danger`

## Project Status

MVP skeleton complete:
- [x] Multi-tenant database schema with migrations
- [x] JWT-based auth (signup, login, session)
- [x] Tenant-scoped API (customers, leads, jobs, dashboard)
- [x] React frontend shell (login, signup, dashboard, customers, leads)
- [x] Shared dark theme design system
- [x] Responsive sidebar navigation

Next modules to build:
- [ ] Estimates & quotes
- [ ] Scheduling calendar
- [ ] Communications (email/SMS)
- [ ] AI employee integrations
- [ ] Role-based access control UI
- [ ] Settings & team management

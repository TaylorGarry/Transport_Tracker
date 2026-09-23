# Transport Tracking Client

Phase 1 frontend for authentication, protected dashboards, and SuperAdmin user management.

## Setup

```bash
npm install
```

Create `Client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

## Commands

```bash
npm run dev
npm run build
npm run typecheck
```

## Implemented

- Login with email or employee ID
- Remember-me token storage
- AuthProvider and protected routes
- Role redirects for SuperAdmin, Transport Manager, Driver, and Employee
- Authenticated shell with role-aware navigation
- SuperAdmin dashboard summaries
- Transport Manager, Driver, and Employee dashboard shells
- User management table with search, role/status filters, create/edit, activation, and permission management

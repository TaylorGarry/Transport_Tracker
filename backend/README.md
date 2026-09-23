# Transport Tracking Server

Phase 1 backend foundation for authentication, user management, roles, and permissions.

## Setup

```bash
npm install
```

Create `Server/.env` from `Server/.env.example` and fill the blank values:

```env
PORT=5000
MONGO_URI=
JWT_SECRET=change-this-long-random-secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
SUPER_ADMIN_NAME=System Admin
SUPER_ADMIN_EMAIL=admin@example.com
SUPER_ADMIN_PASSWORD=ChangeMe123!
```

## Commands

```bash
npm run dev
npm run build
npm start
npm run seed:admin
```

## Roles

`SUPER_ADMIN`, `TRANSPORT_MANAGER`, `DRIVER`, `EMPLOYEE`

`SUPER_ADMIN` bypasses permission checks. `TRANSPORT_MANAGER` access is permission-based.

## API

```text
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me
POST   /api/auth/change-password
POST   /api/auth/forgot-password
POST   /api/auth/reset-password
GET    /api/users
POST   /api/users
GET    /api/users/:id
PATCH  /api/users/:id
PATCH  /api/users/:id/status
DELETE /api/users/:id
GET    /api/users/:id/permissions
PUT    /api/users/:id/permissions
GET    /api/permissions
```

Send authenticated requests with `Authorization: Bearer <token>`.

# roomify
Distributed Hotel Booking &amp; Inventory Management System

Two separate applications:

- `frontend/`: the public booking site and the admin console (Next.js, TypeScript, Tailwind CSS)
- `backend/`: the REST API (Express, TypeScript, Prisma, PostgreSQL)

The app's display name is set in one place, `frontend/src/config/site.ts`. The database is `roomify_db`.

## What you need

- Node.js 22.12 or newer
- PostgreSQL running on this computer (pgAdmin is optional, for browsing the data), or Docker: `docker compose up -d` starts PostgreSQL 16 and Redis 7 with the settings in `docker-compose.yml`

## First-time setup

1. Install the backend's packages:

   ```
   cd backend
   npm install
   ```

2. Copy `backend/.env.example` to `backend/.env`. In `.env`, replace `YOUR_USER` and `YOUR_PASSWORD` with your PostgreSQL login, and set `APP_TIMEZONE` to your hotels' time zone.

3. Create `roomify_db` and its tables. If the database doesn't exist yet, this command creates it:

   ```
   npm run db:setup
   ```

4. Optional: add made-up sample data. It does nothing if hotels already exist.

   ```
   npm run db:seed
   ```

5. Install the frontend's packages:

   ```
   cd ../frontend
   npm install
   ```

## Start the apps

Use two terminals, both opened in this folder.

Terminal 1, the backend:

```
cd backend
npm run dev
```

Terminal 2, the frontend:

```
cd frontend
npm run dev
```

- Public site: http://localhost:3000
- Admin console: http://localhost:3000/admin
- Health check: http://127.0.0.1:4000/api/v1/health

For production builds, run `npm run build` and then `npm run start` in each folder.

## Folders

```
backend/
  prisma/schema.prisma   Tables: users, customers, hotels, room_types, rooms, bookings, booking_rooms, inventory, daily_pricing, payments, audit_logs (explained in prisma/README.md)
  prisma/migrations/     SQL applied to the database, in order
  prisma/seed.ts         Sample data for development
  src/config/            Environment variables, database connection, CORS
  src/routes/            URL to controller mapping
  src/controllers/       Read the request, send the response
  src/services/          Business logic and database queries
  src/middleware/        Error handling and unknown URLs
  src/utils/             Small shared helpers
  src/app.ts             Builds the Express app
  src/server.ts          Starts it
frontend/
  src/app/               Pages and the root layout (navbar, toasts, theme colours)
  src/app/properties/    Property search and hotel details with room selection
  src/app/checkout/      Booking form, then confirmation/ shows the receipt
  src/app/my-stays/      A customer's bookings
  src/app/login/         Login and register/ pages
  src/app/admin/         Engine Console: dashboard, hotels, rooms, bookings, simulator
  src/components/ui/     General building blocks (Button, Badge, Card, Toast)
  src/components/layout/ Public navbar, admin sidebar shell, page header
  src/components/hotel/  Public cards: hero search, property card, room card
  src/components/booking/ Checkout summary and My Stays rows
  src/components/admin/  Console sections: stat cards, recent bookings, concurrency lab
  src/config/            App name, menu items, API address
  src/lib/               API client, date maths, formatting, mock data
  src/services/          One function per API endpoint
  src/types/             Shared Hotel, Room, Booking and User shapes, and API response shapes
docker-compose.yml       PostgreSQL 16 and Redis 7 for local development
```

## API

All paths start with `/api/v1`. Successful responses are `{ "data": ... }` and errors are `{ "error": { "code", "message" } }`.

| Method and path | Returns |
| --- | --- |
| `GET /health` | API and database status. 503 if the database is down |
| `GET /dashboard/summary` | Totals, and rooms available tonight |
| `GET /dashboard/recent-bookings?limit=8` | Latest bookings, 1 to 50 |

A room counts as available when it isn't under maintenance and has no pending, confirmed or checked-in booking for tonight.

## Changing the database

Edit `backend/prisma/schema.prisma`, then run `npm run db:migrate` in `backend/`. It asks for a name and writes a new migration. Commit that file.

## Good to know

- There is no login yet. Both apps accept connections from this computer only. Add authentication before changing that.
- Prisma is kept on version 7. `backend/package.json` also forces patched versions of `effect` and `mysql2`, which Prisma's command-line tool uses, because the ones it asks for have known security problems. Remove the `overrides` once Prisma updates them.
- Redis is planned for a later phase and isn't used.

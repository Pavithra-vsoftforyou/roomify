# roomify
Distributed Hotel Booking &amp; Inventory Management System

Two separate applications:

- `frontend/`: the admin dashboard (Next.js, TypeScript, Tailwind CSS)
- `backend/`: the REST API (Express, TypeScript, Prisma, PostgreSQL)

The app's display name is set in one place, `frontend/config/site.ts`. The database is `bookmesh_db`.

## What you need

- Node.js 22.12 or newer
- PostgreSQL running on this computer (pgAdmin is optional, for browsing the data)

## First-time setup

1. Install the backend's packages:

   ```
   cd backend
   npm install
   ```

2. Copy `backend/.env.example` to `backend/.env`. In `.env`, replace `YOUR_USER` and `YOUR_PASSWORD` with your PostgreSQL login, and set `APP_TIMEZONE` to your hotels' time zone.

3. Create `bookmesh_db` and its tables. If the database doesn't exist yet, this command creates it:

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

- Dashboard: http://localhost:3000
- Health check: http://127.0.0.1:4000/api/v1/health

For production builds, run `npm run build` and then `npm run start` in each folder.

## Folders

```
backend/
  prisma/schema.prisma   Tables: hotels, rooms, customers, bookings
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
  app/                   Pages, layout and theme colours
  components/ui/         General building blocks (card, badge, button)
  components/layout/     Sidebar, mobile menu, page header
  components/dashboard/  Dashboard sections
  config/                App name, menu items, API address
  lib/                   API client and formatting
  services/              One function per API endpoint
  types/                 Shapes of the API's responses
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

# Roomify database

PostgreSQL, local only, managed with Prisma. The schema is in `schema.prisma`; the SQL that
Prisma can't express (the overlap guard, check constraints, triggers) is at the end of the
`init` migration. Connection details live in `backend/.env` only (see `.env.example`); the
app reads `DATABASE_URL` and nothing else.

```bash
npm run db:setup    # apply migrations to the database named in DATABASE_URL
npm run db:seed     # add sample hotels, rooms, customers and bookings (skips if hotels exist)
npm run db:migrate  # create a new migration after editing schema.prisma
npm run db:studio   # browse the data
```

## How availability works

Three layers, from the one that is always right to the one that is fastest:

1. **`booking_rooms` is the truth.** Every stay pins a physical room for a date range. A
   PostgreSQL `EXCLUDE` constraint (`booking_rooms_no_overlap`) refuses any second row for
   the same room whose `[check_in, check_out)` range overlaps a live row. Two concurrent
   requests for the last room can't both succeed, however the application code is written.
   The check-out day is open, so a guest can check in the morning another leaves.
2. **Cancelled or no-show bookings release their rooms.** A trigger stamps `released_at` on
   their `booking_rooms` rows, and released rows are ignored by the constraint, so the room
   can be sold again.
3. **`inventory` is a per-night rollup per room type** (total, booked, blocked), so the search
   page can answer "any Deluxe free on the 26th?" from one row instead of scanning stays.
   Application code updates it when a booking is created, cancelled or a room is blocked;
   if it ever disagrees with `booking_rooms`, `booking_rooms` wins and the rollup is rebuilt.

A trigger also keeps each `booking_rooms` row's dates equal to its booking's dates, so the
guard always sees the dates the guest was sold.

## Models

### People

| Model | Table | What it is |
|---|---|---|
| `User` | `users` | A login. `role` is ADMIN, STAFF or CUSTOMER. Holds a scrypt/bcrypt `passwordHash`, never a password. One optional `Customer` profile. |
| `Customer` | `customers` | A guest who books. Exists without a login so phone and walk-in bookings work; `userId` is filled in once the guest registers. Has many `Booking` and `Payment`. |

### Properties

| Model | Table | What it is |
|---|---|---|
| `Hotel` | `hotels` | A property. Has a unique `slug`, a `currency` used by every price under it, a `timezone` that decides when a night starts, and a `starRating` of 1 to 5. Has many `RoomType`, `Room`, `Booking`, `Inventory`, `DailyPricing`. |
| `RoomType` | `room_types` | What the hotel sells: "Deluxe Room", "Suite". Carries `basePrice`, optional `weekendPrice`, `maxGuests` and amenities. `code` is unique within a hotel. Has many `Room`; pricing and inventory are per room type. |
| `Room` | `rooms` | A physical room with a door number, unique within its hotel. `status` is its condition (ACTIVE, MAINTENANCE, OUT_OF_SERVICE); whether it is free on a night comes from `booking_rooms`. Belongs to one `RoomType`. |

### Bookings

| Model | Table | What it is |
|---|---|---|
| `Booking` | `bookings` | One reservation by one customer at one hotel for a date range. Has a guest-facing `reference`, status (PENDING, CONFIRMED, CHECKED_IN, CHECKED_OUT, CANCELLED, NO_SHOW), `subtotal`, `taxAmount` and `totalAmount` copied at booking time, and an optional unique `idempotencyKey` so a retried request can't create a second booking. Has many `BookingRoom` and `Payment`. |
| `BookingRoom` | `booking_rooms` | One physical room held by a booking. A group booking has several. Stores the dates (so the database can enforce the overlap rule), the `roomTypeId` as sold, the rate charged, nights, line total and `releasedAt`. Unique per booking and room. |

### Availability and pricing

| Model | Table | What it is |
|---|---|---|
| `Inventory` | `inventory` | One row per room type per night: `totalRooms`, `bookedRooms`, `blockedRooms`. Available = total − booked − blocked. A check constraint keeps the counts sane. Unique per room type and date. |
| `DailyPricing` | `daily_pricing` | A night whose price differs from the room type's base or weekend price, with a `reason` (WEEKEND, SEASONAL, EVENT, MANUAL). Unique per room type and date. Nights without a row use the room type's prices. |

### Money

| Model | Table | What it is |
|---|---|---|
| `Payment` | `payments` | One attempt to take or return money for a booking: amount, currency, `method` (CARD, UPI, BANK_TRANSFER, CASH, PAY_AT_HOTEL), `status` (PENDING, AUTHORIZED, CAPTURED, FAILED, REFUNDED), gateway name and reference, and its own `idempotencyKey`. A booking can have several (deposit, balance, refund). |

### Audit

| Model | Table | What it is |
|---|---|---|
| `AuditLog` | `audit_logs` | Who changed what: `userId` (null for the system), `action`, `entityType`, `entityId`, `before` and `after` JSON, IP and user agent. A trigger refuses UPDATE and DELETE, so rows are written once. |

## Relationships at a glance

```
User 1 ─── 0..1 Customer 1 ─── * Booking 1 ─── * BookingRoom * ─── 1 Room * ─── 1 RoomType * ─── 1 Hotel
  │                 │              │                   │                                 │              │
  └ * AuditLog      └ * Payment    └ * Payment         └ 1 RoomType (as sold)            ├ * Inventory  ┤
                                   └ 1 Hotel                                             └ * DailyPricing
```

## Delete rules

- Deleting a hotel cascades to its room types, rooms, inventory and pricing. It is refused
  while the hotel has bookings.
- A room type or room can't be deleted while a booking line points at it.
- A customer can't be deleted while they have bookings or payments.
- Deleting a user keeps their customer profile and audit rows, with the link set to null.
- Deleting a booking removes its room lines; payments block the delete.

## Indexes and uniqueness

Every foreign key is indexed. Unique: `users.email`, `customers.email`, `customers.user_id`,
`hotels.slug`, `(room_types.hotel_id, code)`, `(rooms.hotel_id, room_number)`,
`bookings.reference`, `bookings.idempotency_key`, `(booking_rooms.booking_id, room_id)`,
`(inventory.room_type_id, date)`, `(daily_pricing.room_type_id, date)`, `payments.idempotency_key`.
Date-range lookups use `(booking_rooms.room_id, check_in_date, check_out_date)`,
`(bookings.hotel_id, check_in_date, check_out_date)` and `(inventory.hotel_id, date)`.

## Sample data

`seed.ts` adds 3 hotels (Chennai, Madurai, Bengaluru), 7 room types, 23 rooms (2 under
maintenance), 5 customers, 3 logins (admin, front desk, one guest), 7 bookings including a
two-room group booking and a cancelled one, a New Year peak price for 4 nights, 60 days of
inventory and an audit row per hotel. The login passwords are in the seed file; change them
before the API is reachable by anyone else.

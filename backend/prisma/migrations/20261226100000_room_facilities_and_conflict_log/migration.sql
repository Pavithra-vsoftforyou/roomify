-- Room-specific facilities, shown beside the room type's amenities in the admin table.
ALTER TABLE "rooms" ADD COLUMN "facilities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- Double-booking log.
CREATE TYPE "conflict_stage" AS ENUM ('VALIDATION', 'CONFIRMATION');
CREATE TYPE "conflict_status" AS ENUM ('PREVENTED', 'RESOLVED');

CREATE TABLE "booking_conflicts" (
    "id" UUID NOT NULL,
    "hotel_id" UUID NOT NULL,
    "room_type_id" UUID NOT NULL,
    "room_id" UUID,
    "conflicting_booking_id" UUID,
    "customer_id" UUID,
    "attempt_key" VARCHAR(64),
    "guest_name" VARCHAR(200),
    "guest_email" VARCHAR(255),
    "check_in_date" DATE NOT NULL,
    "check_out_date" DATE NOT NULL,
    "requested_rooms" SMALLINT NOT NULL,
    "available_rooms" SMALLINT NOT NULL,
    "quoted_amount" DECIMAL(12,2),
    "currency" CHAR(3) NOT NULL,
    "stage" "conflict_stage" NOT NULL,
    "status" "conflict_status" NOT NULL DEFAULT 'PREVENTED',
    "reason" VARCHAR(255) NOT NULL,
    "conflict_start" DATE NOT NULL,
    "conflict_end" DATE NOT NULL,
    "detected_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(3),

    CONSTRAINT "booking_conflicts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "booking_conflicts_dates_check" CHECK ("check_out_date" > "check_in_date" AND "conflict_end" > "conflict_start")
);

CREATE INDEX "booking_conflicts_hotel_id_detected_at_idx" ON "booking_conflicts"("hotel_id", "detected_at");
CREATE INDEX "booking_conflicts_status_stage_idx" ON "booking_conflicts"("status", "stage");
CREATE INDEX "booking_conflicts_detected_at_idx" ON "booking_conflicts"("detected_at");

ALTER TABLE "booking_conflicts" ADD CONSTRAINT "booking_conflicts_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "booking_conflicts" ADD CONSTRAINT "booking_conflicts_room_type_id_fkey" FOREIGN KEY ("room_type_id") REFERENCES "room_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "booking_conflicts" ADD CONSTRAINT "booking_conflicts_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "booking_conflicts" ADD CONSTRAINT "booking_conflicts_conflicting_booking_id_fkey" FOREIGN KEY ("conflicting_booking_id") REFERENCES "bookings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "booking_conflicts" ADD CONSTRAINT "booking_conflicts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

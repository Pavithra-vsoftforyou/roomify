-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "adult_count" SMALLINT NOT NULL DEFAULT 1,
ADD COLUMN     "child_count" SMALLINT NOT NULL DEFAULT 0,
ADD COLUMN     "guest_email" VARCHAR(255),
ADD COLUMN     "guest_name" VARCHAR(200);

-- AlterTable
ALTER TABLE "hotels" ADD COLUMN     "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "rating" DECIMAL(2,1) NOT NULL DEFAULT 4.5,
ADD COLUMN     "review_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "tagline" VARCHAR(60);


-- Existing stays were all adults; keep the new breakdown consistent with guest_count before enforcing it.
UPDATE "bookings" SET "adult_count" = "guest_count";
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_guest_breakdown_check"
  CHECK ("adult_count" >= 1 AND "child_count" >= 0 AND "adult_count" + "child_count" = "guest_count");
ALTER TABLE "hotels" ADD CONSTRAINT "hotels_rating_check" CHECK ("rating" BETWEEN 1 AND 5);

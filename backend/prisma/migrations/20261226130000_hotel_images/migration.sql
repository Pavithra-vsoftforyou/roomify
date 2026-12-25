-- Hotel photos uploaded from the admin console. Files live on the API server's disk; this
-- table keeps their URL, gallery order and which one is the cover.
CREATE TABLE "hotel_images" (
    "id" UUID NOT NULL,
    "hotel_id" UUID NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "alt_text" VARCHAR(200),
    "mime_type" VARCHAR(40) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hotel_images_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "hotel_images_size_check" CHECK ("size_bytes" > 0)
);

CREATE INDEX "hotel_images_hotel_id_sort_order_idx" ON "hotel_images"("hotel_id", "sort_order");

-- At most one cover image per hotel.
CREATE UNIQUE INDEX "hotel_images_one_primary_per_hotel" ON "hotel_images"("hotel_id") WHERE "is_primary";

ALTER TABLE "hotel_images" ADD CONSTRAINT "hotel_images_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

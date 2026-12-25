"use client";

import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { HOTEL_GRADIENTS, themeForSlug } from "@/components/hotel/gradients";
import type { HotelImage } from "@/types/api";

interface HotelGalleryProps {
  images: HotelImage[];
  slug: string;
  hotelName: string;
}

/** The property page's photo grid: cover large, then thumbnails; any tile opens a full-screen viewer. */
export function HotelGallery({ images, slug, hotelName }: HotelGalleryProps) {
  const [openAt, setOpenAt] = useState<number | null>(null);
  const gradient = HOTEL_GRADIENTS[themeForSlug(slug)];

  if (images.length === 0) {
    return (
      <div aria-hidden className="mt-5 grid h-64 grid-cols-2 gap-2 md:h-80 md:grid-cols-4">
        <div className={`col-span-2 rounded-xl ${gradient}`} />
        <div className="hidden gap-2 md:grid">
          <div className={`rounded-xl ${gradient} opacity-80`} />
          <div className={`rounded-xl ${gradient} opacity-60`} />
        </div>
        <div className={`hidden rounded-xl md:block ${gradient} opacity-70`} />
      </div>
    );
  }

  const [cover, ...rest] = images;
  const side = rest.slice(0, 3);
  const more = images.length - 1 - side.length;
  const alt = (image: HotelImage, index: number) => image.altText ?? `${hotelName} photo ${index + 1}`;

  return (
    <>
      <div className="mt-5 grid h-64 grid-cols-2 gap-2 md:h-80 md:grid-cols-4">
        <button type="button" onClick={() => setOpenAt(0)} className="group relative col-span-2 overflow-hidden rounded-xl bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
          <Image src={cover!.url} alt={alt(cover!, 0)} fill unoptimized priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform group-hover:scale-[1.02]" />
        </button>
        {side.map((image, offset) => {
          const index = offset + 1;
          const isLast = offset === side.length - 1;
          return (
            <button
              key={image.id}
              type="button"
              onClick={() => setOpenAt(index)}
              className={`group relative overflow-hidden rounded-xl bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ${offset === 0 ? "" : "hidden md:block"} ${side.length === 1 ? "md:col-span-2" : ""} ${side.length === 2 && offset === 1 ? "md:row-span-1" : ""}`}
            >
              <Image src={image.url} alt={alt(image, index)} fill unoptimized sizes="(min-width: 768px) 25vw, 50vw" className="object-cover transition-transform group-hover:scale-[1.02]" />
              {isLast && more > 0 && (
                <span className="absolute inset-0 grid place-items-center bg-navy-deep/60 text-sm font-semibold text-white">
                  <span className="inline-flex items-center gap-1.5"><Images aria-hidden className="size-4" />+{more} more</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      <button type="button" onClick={() => setOpenAt(0)} className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-gold-ink hover:underline">
        <Images aria-hidden className="size-3.5" />
        View all {images.length} {images.length === 1 ? "photo" : "photos"}
      </button>
      {openAt !== null && <Lightbox images={images} start={openAt} hotelName={hotelName} onClose={() => setOpenAt(null)} />}
    </>
  );
}

function Lightbox({ images, start, hotelName, onClose }: { images: HotelImage[]; start: number; hotelName: string; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const count = images.length;
  const image = images[index]!;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") setIndex((current) => (current + 1) % count);
      if (event.key === "ArrowLeft") setIndex((current) => (current - 1 + count) % count);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, onClose]);

  return (
    <div role="dialog" aria-modal aria-label={`${hotelName} photos`} className="fixed inset-0 z-50 flex flex-col bg-navy-deep/95 text-white" onClick={onClose}>
      <div className="flex items-center justify-between px-4 py-3" onClick={(event) => event.stopPropagation()}>
        <p className="text-sm">
          <span className="font-semibold">{hotelName}</span>
          <span className="ml-2 text-white/70">{index + 1} / {count}</span>
        </p>
        <button type="button" aria-label="Close photos" onClick={onClose} className="grid size-9 place-items-center rounded-lg hover:bg-white/10">
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <div className="relative flex-1" onClick={(event) => event.stopPropagation()}>
        <Image key={image.id} src={image.url} alt={image.altText ?? `${hotelName} photo ${index + 1}`} fill unoptimized sizes="100vw" className="object-contain" />
        {count > 1 && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => setIndex((index - 1 + count) % count)} className="absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/40 hover:bg-black/60">
              <ChevronLeft aria-hidden className="size-6" />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => setIndex((index + 1) % count)} className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/40 hover:bg-black/60">
              <ChevronRight aria-hidden className="size-6" />
            </button>
          </>
        )}
      </div>
      {count > 1 && (
        <ul className="flex justify-center gap-2 overflow-x-auto px-4 py-3" onClick={(event) => event.stopPropagation()}>
          {images.map((thumb, thumbIndex) => (
            <li key={thumb.id}>
              <button type="button" aria-label={`Photo ${thumbIndex + 1}`} aria-current={thumbIndex === index} onClick={() => setIndex(thumbIndex)} className={`relative h-14 w-20 overflow-hidden rounded-md border-2 ${thumbIndex === index ? "border-gold" : "border-transparent opacity-60 hover:opacity-100"}`}>
                <Image src={thumb.url} alt="" fill unoptimized sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

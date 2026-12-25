import Image from "next/image";
import type { ReactNode } from "react";
import { HOTEL_GRADIENTS, themeForSlug } from "@/components/hotel/gradients";
import type { HotelImage } from "@/types/api";

interface CoverImageProps {
  image: HotelImage | null;
  /** Picks the gradient shown until a photo is uploaded. */
  slug: string;
  hotelName: string;
  className?: string;
  /** How wide the image renders, for the browser's choice of source. */
  sizes?: string;
  children?: ReactNode;
}

/** A hotel's cover photo, with the themed gradient as the stand-in when none was uploaded. */
export function CoverImage({ image, slug, hotelName, className = "", sizes = "100vw", children }: CoverImageProps) {
  return (
    <div className={`relative overflow-hidden ${HOTEL_GRADIENTS[themeForSlug(slug)]} ${className}`}>
      {image && <Image src={image.url} alt={image.altText ?? hotelName} fill unoptimized sizes={sizes} className="object-cover" />}
      {children}
    </div>
  );
}

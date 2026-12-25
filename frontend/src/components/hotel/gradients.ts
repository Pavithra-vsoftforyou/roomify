import type { HotelTheme } from "@/types";

/** Stands in for a property photo until one exists. */
export const HOTEL_GRADIENTS: Record<HotelTheme, string> = {
  azure: "bg-linear-to-br from-[#0b3d4a] via-[#146b7a] to-[#2aa4b8]",
  heritage: "bg-linear-to-br from-[#3a2210] via-[#7a4a22] to-[#b8803e]",
  skyline: "bg-linear-to-br from-[#121a3a] via-[#243a78] to-[#4f6fd1]",
};

/** Picks a gradient for a hotel from the API, which has no photos yet. */
export function themeForSlug(slug: string): HotelTheme {
  if (slug.includes("heritage")) return "heritage";
  if (slug.includes("skyline")) return "skyline";
  return "azure";
}

/** Describes a hotel's guest rating, as on the property page. */
export function ratingLabel(rating: number): string {
  if (rating >= 4.8) return "Exceptional";
  if (rating >= 4.5) return "Excellent";
  return "Very good";
}

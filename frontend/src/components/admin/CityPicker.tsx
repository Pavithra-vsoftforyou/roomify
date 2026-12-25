"use client";

import { MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { Select } from "@/components/ui/Select";
import type { CityOption } from "@/types/admin";

interface CityPickerProps {
  value: string;
  onChange: (city: string) => void;
  className?: string;
  /** Lets a new city be typed when the list has no match (hotel form). Off for filters. */
  allowNew?: boolean;
  size?: "sm" | "md" | "lg";
  placeholder?: string;
  id?: string;
}

let cityCache: CityOption[] | null = null;

async function loadCities(): Promise<CityOption[]> {
  if (cityCache) return cityCache;
  const response = await fetch("/api/backend/admin/cities");
  if (!response.ok) return [];
  const body = (await response.json()) as { data: CityOption[] };
  cityCache = body.data;
  return cityCache;
}

/** Invalidates the shared list, for after a hotel is saved with a new city. */
export function forgetCities() {
  cityCache = null;
}

/**
 * A searchable dropdown of the cities already in the database. Picking one reuses its exact
 * spelling, so "chennai" never becomes a second Chennai; a new city can be added as typed.
 */
export function CityPicker({ value, onChange, className = "", allowNew = true, size = "lg", placeholder = "Search cities…", id }: CityPickerProps) {
  const [cities, setCities] = useState<CityOption[]>([]);

  useEffect(() => {
    let cancelled = false;
    loadCities().then((list) => {
      if (!cancelled) setCities(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const options = cities.map((city) => ({ value: city.name, label: city.name, hint: `${city.country} · ${city.hotels} ${city.hotels === 1 ? "hotel" : "hotels"}` }));

  return (
    <Select
      id={id}
      value={value}
      onChange={(name) => {
        // "chennai" picks the existing "Chennai"; only a true newcomer keeps its typed spelling.
        const existing = cities.find((city) => city.name.toLowerCase() === name.trim().toLowerCase());
        onChange(existing?.name ?? name.trim());
      }}
      options={options}
      searchable
      creatable={allowNew}
      createLabel={(text) => `Add new city “${text}”`}
      placeholder={placeholder}
      leadingIcon={MapPin}
      size={size}
      className={className}
      emptyText={allowNew ? "Type a city name to add it" : "No cities match"}
    />
  );
}

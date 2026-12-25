"use client";

import { Building2, MapPin } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { Suggestion } from "@/types/api";

interface DestinationInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  inputClassName?: string;
  labelClassName?: string;
}

const DEBOUNCE_MS = 180;
const MIN_QUERY_LENGTH = 2;

/** Text box that suggests matching hotels and cities from the API while the visitor types. */
export function DestinationInput({ value, onChange, className = "", inputClassName = "", labelClassName = "" }: DestinationInputProps) {
  const id = useId();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latestRequest = useRef(0);

  function lookUp(text: string) {
    clearTimeout(timer.current);
    const request = ++latestRequest.current;
    if (text.trim().length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      try {
        const response = await fetch(`/api/backend/hotels/suggest?q=${encodeURIComponent(text.trim())}`);
        if (!response.ok || request !== latestRequest.current) return;
        const body = (await response.json()) as { data: Suggestion[] };
        setSuggestions(body.data);
        setIsOpen(body.data.length > 0);
      } catch {
        // A failed lookup just means no suggestions.
      }
    }, DEBOUNCE_MS);
  }

  function choose(suggestion: Suggestion) {
    onChange(suggestion.value);
    setSuggestions([]);
    setIsOpen(false);
    setHighlighted(-1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlighted((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (event.key === "Enter" && highlighted >= 0) {
      event.preventDefault();
      const suggestion = suggestions[highlighted];
      if (suggestion) choose(suggestion);
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  }

  const listId = `${id}-suggestions`;

  return (
    <div className={`relative ${className}`}>
      <MapPin aria-hidden className="size-4 shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className={labelClassName}>Location / Hotel</label>
        <input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={highlighted >= 0 ? `${listId}-${highlighted}` : undefined}
          autoComplete="off"
          className={inputClassName}
          placeholder="Chennai, Madurai, Bengaluru..."
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setHighlighted(-1);
            lookUp(event.target.value);
          }}
          onFocus={() => suggestions.length > 0 && setIsOpen(true)}
          onBlur={() => setIsOpen(false)}
          onKeyDown={onKeyDown}
        />
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label="Suggestions"
        hidden={!isOpen}
        className="absolute top-full left-0 z-30 mt-2 w-max max-w-[min(22rem,calc(100vw-2rem))] min-w-72 overflow-hidden rounded-xl border border-line bg-surface py-1 text-left shadow-xl"
      >
        {suggestions.map((suggestion, index) => {
          const Icon = suggestion.type === "city" ? MapPin : Building2;
          return (
            <li
              key={`${suggestion.type}-${suggestion.value}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === highlighted}
              // Mouse down, not click, so the input's blur doesn't close the list first.
              onMouseDown={(event) => {
                event.preventDefault();
                choose(suggestion);
              }}
              onMouseEnter={() => setHighlighted(index)}
              className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 ${index === highlighted ? "bg-gold-soft" : ""}`}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-canvas text-gold-ink">
                <Icon aria-hidden className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-ink">{suggestion.label}</span>
                <span className="block truncate text-xs text-muted">{suggestion.detail}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

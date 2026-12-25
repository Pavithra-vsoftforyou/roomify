"use client";

import { X } from "lucide-react";
import { useId, useState } from "react";

interface ChipInputProps {
  values: string[];
  onChange: (values: string[]) => void;
  /** Existing values offered as the user types. */
  suggestions?: string[];
  placeholder?: string;
  /** Also split pasted or typed text on commas, for lists such as "301, 302, 303". */
  splitOnComma?: boolean;
  maxItems?: number;
  "aria-label": string;
}

/** Type a value and press Enter to add a chip; Backspace on an empty field removes the last one. */
export function ChipInput({ values, onChange, suggestions = [], placeholder, splitOnComma = false, maxItems = 50, "aria-label": ariaLabel }: ChipInputProps) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const listId = useId();

  const needle = draft.trim().toLowerCase();
  const taken = new Set(values.map((value) => value.toLowerCase()));
  const matches = needle ? suggestions.filter((item) => item.toLowerCase().includes(needle) && !taken.has(item.toLowerCase())).slice(0, 6) : [];

  function add(raw: string) {
    const parts = (splitOnComma ? raw.split(",") : [raw]).map((part) => part.trim()).filter(Boolean);
    if (parts.length === 0) return;
    const next = [...values];
    for (const part of parts) {
      const canonical = suggestions.find((item) => item.toLowerCase() === part.toLowerCase()) ?? part;
      if (!next.some((value) => value.toLowerCase() === canonical.toLowerCase()) && next.length < maxItems) next.push(canonical);
    }
    onChange(next);
    setDraft("");
  }

  return (
    <div className="relative">
      <div className="mt-2 flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1.5 focus-within:border-gold">
        {values.map((value) => (
          <span key={value} className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2.5 py-1 text-xs font-medium text-gold-ink">
            {value}
            <button type="button" aria-label={`Remove ${value}`} onClick={() => onChange(values.filter((item) => item !== value))} className="grid size-4 place-items-center rounded-full hover:bg-gold/30">
              <X aria-hidden className="size-3" />
            </button>
          </span>
        ))}
        <input
          aria-label={ariaLabel}
          aria-autocomplete="list"
          aria-controls={listId}
          value={draft}
          placeholder={values.length === 0 ? placeholder : undefined}
          onChange={(event) => {
            if (splitOnComma && event.target.value.includes(",")) add(event.target.value);
            else setDraft(event.target.value);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            if (draft.trim()) add(draft);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add(matches[0] && needle && matches[0].toLowerCase().startsWith(needle) ? matches[0] : draft);
            } else if (event.key === "Backspace" && !draft && values.length > 0) {
              onChange(values.slice(0, -1));
            }
          }}
          className="min-w-24 flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-muted/70"
        />
      </div>
      {focused && matches.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 w-full rounded-lg border border-line bg-surface py-1 shadow-lg">
          {matches.map((item) => (
            <li key={item} role="option" aria-selected={false}>
              <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => add(item)} className="w-full px-3 py-2 text-left text-sm hover:bg-canvas">
                {item}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

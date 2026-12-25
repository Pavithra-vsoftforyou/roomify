"use client";

import { Check, ChevronDown, Plus, Search, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

export interface SelectOption {
  value: string;
  label: string;
  /** Smaller text after the label, such as a count. */
  hint?: string;
  disabled?: boolean;
}

export type SelectSize = "sm" | "md" | "lg";

interface BaseProps {
  options: SelectOption[];
  placeholder?: string;
  /** Shows a search box in the list and filters as you type. */
  searchable?: boolean;
  /** With `searchable`: lets a value that matches no option be chosen as typed. */
  creatable?: boolean;
  createLabel?: (text: string) => string;
  disabled?: boolean;
  /** Submits the value with a plain form, like a native select. */
  name?: string;
  id?: string;
  "aria-label"?: string;
  className?: string;
  size?: SelectSize;
  leadingIcon?: LucideIcon;
  /** Text shown when the search matches nothing. */
  emptyText?: string;
}

interface SingleProps extends BaseProps {
  multiple?: false;
  value: string;
  onChange: (value: string) => void;
}

interface MultipleProps extends BaseProps {
  multiple: true;
  value: string[];
  onChange: (values: string[]) => void;
}

export type SelectProps = SingleProps | MultipleProps;

const SIZE_CLASSES: Record<SelectSize, string> = {
  sm: "min-h-9 py-1.5 pl-3 text-sm",
  md: "min-h-10 py-2 pl-3 text-sm",
  lg: "min-h-11 py-2.5 pl-3.5 text-sm",
};

/**
 * The application's one dropdown: a button that opens a list, with optional search, multiple
 * choice and "add as typed". Arrow keys move, Enter picks, Escape closes, typing searches.
 */
export function Select(props: SelectProps) {
  const { options, placeholder = "Select…", searchable = false, creatable = false, createLabel, disabled = false, name, id, className = "", size = "md", leadingIcon: LeadingIcon, emptyText = "No matches" } = props;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const generatedId = useId();
  const listId = `${generatedId}-list`;
  const triggerId = id ?? `${generatedId}-trigger`;

  const selected = props.multiple ? props.value : props.value ? [props.value] : [];
  const needle = query.trim().toLowerCase();
  const matches = needle ? options.filter((option) => option.label.toLowerCase().includes(needle) || option.value.toLowerCase().includes(needle)) : options;
  const exact = options.some((option) => option.label.toLowerCase() === needle || option.value.toLowerCase() === needle);
  const canCreate = creatable && searchable && needle.length > 0 && !exact;
  const rows: SelectOption[] = canCreate ? [...matches, { value: query.trim(), label: createLabel ? createLabel(query.trim()) : `Add “${query.trim()}”` }] : matches;

  // Close when focus or a pointer lands outside.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Keep the highlighted row in view while arrowing through a long list.
  useLayoutEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${highlight}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, highlight]);

  function show() {
    if (disabled) return;
    setQuery("");
    const current = Math.max(0, options.findIndex((option) => selected.includes(option.value)));
    setHighlight(current);
    setOpen(true);
    if (searchable) requestAnimationFrame(() => searchRef.current?.focus());
  }

  function hide(refocus = true) {
    setOpen(false);
    setQuery("");
    if (refocus) triggerRef.current?.focus();
  }

  function pick(option: SelectOption) {
    if (option.disabled) return;
    if (props.multiple) {
      const next = props.value.includes(option.value) ? props.value.filter((value) => value !== option.value) : [...props.value, option.value];
      props.onChange(next);
      setQuery("");
      searchRef.current?.focus();
      return;
    }
    props.onChange(option.value);
    hide();
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        show();
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setHighlight((index) => Math.min(rows.length - 1, index + 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setHighlight((index) => Math.max(0, index - 1));
        break;
      case "Home":
        event.preventDefault();
        setHighlight(0);
        break;
      case "End":
        event.preventDefault();
        setHighlight(rows.length - 1);
        break;
      case "Enter":
        event.preventDefault();
        if (rows[highlight]) pick(rows[highlight]);
        break;
      case "Escape":
        event.preventDefault();
        hide();
        break;
      case "Tab":
        hide(false);
        break;
      case "Backspace":
        if (props.multiple && query === "" && props.value.length > 0) props.onChange(props.value.slice(0, -1));
        break;
      default:
        // Typing on the closed-style trigger of a plain list jumps to the first match.
        if (!searchable && event.key.length === 1) {
          const index = options.findIndex((option) => option.label.toLowerCase().startsWith(event.key.toLowerCase()));
          if (index >= 0) setHighlight(index);
        }
    }
  }

  const labelOf = (value: string) => options.find((option) => option.value === value)?.label ?? value;
  const hasValue = selected.length > 0;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {name && (props.multiple ? props.value.map((value) => <input key={value} type="hidden" name={name} value={value} />) : <input type="hidden" name={name} value={props.value} />)}
      <button
        ref={triggerRef}
        type="button"
        id={triggerId}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        aria-label={props["aria-label"]}
        disabled={disabled}
        onClick={() => (open ? hide() : show())}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center gap-2 rounded-lg border bg-surface pr-9 text-left outline-none transition-colors ${SIZE_CLASSES[size]} ${
          open ? "border-gold ring-2 ring-gold/25" : "border-line hover:border-muted/60"
        } focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/25 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted ${LeadingIcon ? "pl-9" : ""}`}
      >
        {LeadingIcon && <LeadingIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />}
        {props.multiple && hasValue ? (
          <span className="flex flex-wrap gap-1">
            {props.value.map((value) => (
              <span key={value} className="inline-flex items-center gap-1 rounded-md bg-canvas px-1.5 py-0.5 text-xs font-medium">
                {labelOf(value)}
                <span
                  role="button"
                  aria-label={`Remove ${labelOf(value)}`}
                  tabIndex={-1}
                  onClick={(event) => {
                    event.stopPropagation();
                    props.onChange(props.value.filter((item) => item !== value));
                  }}
                  className="grid size-4 place-items-center rounded hover:bg-line"
                >
                  <X aria-hidden className="size-3" />
                </span>
              </span>
            ))}
          </span>
        ) : (
          <span className={`block truncate ${hasValue ? "text-ink" : "text-muted"}`}>{hasValue ? labelOf(selected[0]!) : placeholder}</span>
        )}
        <ChevronDown aria-hidden className={`pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-full min-w-44 overflow-hidden rounded-lg border border-line bg-surface shadow-lg" onKeyDown={onKeyDown}>
          {searchable && (
            <div className="relative border-b border-line">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                ref={searchRef}
                type="text"
                role="searchbox"
                aria-label="Search options"
                aria-controls={listId}
                aria-autocomplete="list"
                autoComplete="off"
                value={query}
                placeholder="Type to search…"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setHighlight(0);
                }}
                className="w-full bg-transparent py-2 pr-3 pl-9 text-sm outline-none placeholder:text-muted/70"
              />
            </div>
          )}
          <ul ref={listRef} id={listId} role="listbox" aria-multiselectable={props.multiple || undefined} aria-labelledby={triggerId} className="max-h-60 overflow-y-auto py-1">
            {rows.length === 0 && <li className="px-3 py-2 text-sm text-muted">{emptyText}</li>}
            {rows.map((option, index) => {
              const isSelected = selected.includes(option.value);
              const isCreate = canCreate && index === rows.length - 1;
              return (
                <li
                  key={`${isCreate ? "new:" : ""}${option.value}`}
                  role="option"
                  data-index={index}
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setHighlight(index)}
                  onClick={() => pick(option)}
                  className={`flex min-h-10 cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm ${
                    option.disabled ? "cursor-not-allowed text-muted/60" : index === highlight ? "bg-canvas" : ""
                  } ${isSelected ? "font-semibold text-ink" : ""}`}
                >
                  <span className="min-w-0 truncate">
                    {isCreate && <Plus aria-hidden className="mr-1.5 inline size-3.5 text-gold-ink" />}
                    {option.label}
                    {option.hint && <span className="ml-1.5 text-xs font-normal text-muted">{option.hint}</span>}
                  </span>
                  {isSelected && <Check aria-hidden className="size-4 shrink-0 text-gold-ink" />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

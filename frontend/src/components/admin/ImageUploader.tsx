"use client";

import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { HotelImage } from "@/types/admin";

export const MAX_IMAGE_MB = 5;
export const MAX_IMAGES = 12;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ACCEPTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

/** One tile of the gallery being edited: a saved photo, or a file chosen in this form. */
export type GalleryItem = { key: string; kind: "existing"; id: string; url: string } | { key: string; kind: "new"; file: File; previewUrl: string };

export interface GalleryDraft {
  items: GalleryItem[];
  primaryKey: string | null;
}

export function draftFrom(images: HotelImage[]): GalleryDraft {
  const items = images.map((image) => ({ key: image.id, kind: "existing" as const, id: image.id, url: image.url }));
  return { items, primaryKey: images.find((image) => image.isPrimary)?.id ?? items[0]?.key ?? null };
}

/** Appends the chosen files and the gallery order the API expects to a form. */
export function appendGallery(form: FormData, draft: GalleryDraft): void {
  let upload = 0;
  const gallery = draft.items.map((item) => {
    const isPrimary = item.key === draft.primaryKey;
    if (item.kind === "existing") return { id: item.id, isPrimary };
    form.append("images", item.file, item.file.name);
    return { upload: upload++, isPrimary };
  });
  form.append("gallery", JSON.stringify(gallery));
}

/** What the first bytes say the file is; a renamed text file has no image signature. */
async function sniffType(file: File): Promise<string | null> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (head.length < 12) return null;
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...head.subarray(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Why a file can't be added, or null when it can. Checked here so nothing is sent that the server would refuse. */
async function rejectReason(file: File): Promise<string | null> {
  if (!ACCEPTED_TYPES.has(file.type) || !ACCEPTED_EXTENSIONS.test(file.name)) return `${file.name}: only JPG, JPEG, PNG and WebP images are accepted`;
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `${file.name}: larger than ${MAX_IMAGE_MB} MB`;
  if (file.size === 0) return `${file.name}: empty file`;
  if ((await sniffType(file)) === null) return `${file.name}: not a real JPG, PNG or WebP image`;
  return null;
}

interface ImageUploaderProps {
  draft: GalleryDraft;
  onChange: (draft: GalleryDraft) => void;
}

/**
 * Pick several photos at once, see them as thumbnails, drop or reorder them, and mark the cover.
 * Files stay in the browser until the hotel is saved; previews are object URLs released on removal.
 */
export function ImageUploader({ draft, onChange }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  // Every preview URL made by this form, released one by one on removal and all together on unmount.
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const held = previews.current;
    return () => {
      for (const url of held) URL.revokeObjectURL(url);
      held.clear();
    };
  }, []);

  async function add(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const problems: string[] = [];
    const accepted: GalleryItem[] = [];
    for (const file of files) {
      const reason = await rejectReason(file);
      if (reason) {
        problems.push(reason);
        continue;
      }
      if (draft.items.length + accepted.length >= MAX_IMAGES) {
        problems.push(`A hotel can have at most ${MAX_IMAGES} images; ${file.name} was skipped`);
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      previews.current.add(previewUrl);
      accepted.push({ key: `new-${crypto.randomUUID()}`, kind: "new", file, previewUrl });
    }
    setErrors(problems);
    if (accepted.length === 0) return;
    const items = [...draft.items, ...accepted];
    onChange({ items, primaryKey: draft.primaryKey ?? items[0]!.key });
  }

  function remove(key: string) {
    const gone = draft.items.find((item) => item.key === key);
    if (gone?.kind === "new") {
      URL.revokeObjectURL(gone.previewUrl);
      previews.current.delete(gone.previewUrl);
    }
    const items = draft.items.filter((item) => item.key !== key);
    onChange({ items, primaryKey: draft.primaryKey === key ? (items[0]?.key ?? null) : draft.primaryKey });
  }

  function move(key: string, step: -1 | 1) {
    const from = draft.items.findIndex((item) => item.key === key);
    const to = from + step;
    if (from < 0 || to < 0 || to >= draft.items.length) return;
    const items = [...draft.items];
    const [moved] = items.splice(from, 1);
    items.splice(to, 0, moved!);
    onChange({ ...draft, items });
  }

  const count = draft.items.length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">Hotel Photos</p>
        <p className="text-xs text-muted">{count === 0 ? "No photos yet" : `${count} of ${MAX_IMAGES}`} • JPG, PNG or WebP, up to {MAX_IMAGE_MB} MB each</p>
      </div>
      <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple onChange={add} className="sr-only" aria-label="Choose hotel photos" />

      {count > 0 && (
        <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Chosen photos, in gallery order">
          {draft.items.map((item, index) => {
            const isPrimary = item.key === draft.primaryKey;
            const src = item.kind === "existing" ? item.url : item.previewUrl;
            const name = item.kind === "existing" ? `Saved photo ${index + 1}` : item.file.name;
            return (
              <li key={item.key} className={`group relative aspect-[4/3] overflow-hidden rounded-lg border bg-canvas ${isPrimary ? "border-gold ring-2 ring-gold/50" : "border-line"}`}>
                <Image src={src} alt={name} fill unoptimized className="object-cover" sizes="160px" />
                {isPrimary && (
                  <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-gold px-1.5 py-0.5 text-[0.6rem] font-bold text-navy-deep">
                    <Star aria-hidden className="size-2.5 fill-current" />
                    Cover
                  </span>
                )}
                {item.kind === "new" && <span className="absolute top-1.5 right-1.5 rounded-md bg-navy-deep/80 px-1.5 py-0.5 text-[0.6rem] font-semibold text-white">New</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-navy-deep/80 p-1 text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                  <button type="button" aria-label={`Move ${name} earlier`} disabled={index === 0} onClick={() => move(item.key, -1)} className="rounded p-1 hover:bg-white/15 disabled:opacity-30">
                    <ArrowLeft aria-hidden className="size-3.5" />
                  </button>
                  <button type="button" aria-label={`Make ${name} the cover`} aria-pressed={isPrimary} onClick={() => onChange({ ...draft, primaryKey: item.key })} className="rounded p-1 hover:bg-white/15">
                    <Star aria-hidden className={`size-3.5 ${isPrimary ? "fill-gold text-gold" : ""}`} />
                  </button>
                  <button type="button" aria-label={`Remove ${name}`} onClick={() => remove(item.key)} className="rounded p-1 hover:bg-white/15">
                    <Trash2 aria-hidden className="size-3.5" />
                  </button>
                  <button type="button" aria-label={`Move ${name} later`} disabled={index === count - 1} onClick={() => move(item.key, 1)} className="rounded p-1 hover:bg-white/15 disabled:opacity-30">
                    <ArrowRight aria-hidden className="size-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {count < MAX_IMAGES && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line py-3 text-sm font-medium text-muted hover:border-gold hover:text-gold-ink"
        >
          <ImagePlus aria-hidden className="size-5" />
          {count === 0 ? "Add photos" : "Add more photos"}
        </button>
      )}
      {count > 0 && <p className="mt-2 text-xs text-muted">Hover a photo to reorder it, set it as the cover, or remove it. The cover is shown on listing cards.</p>}
      {errors.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-lg bg-negative-soft px-3 py-2 text-xs text-negative" role="alert">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

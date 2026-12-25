import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { IMAGE_TYPES, MAX_IMAGES_PER_HOTEL, UPLOADS_DIR, UPLOADS_URL_PREFIX } from "../config/uploads.js";
import type { Prisma } from "../generated/prisma/client.js";
import { ApiError } from "../utils/api-error.js";

export interface HotelImageRow {
  id: string;
  url: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

/**
 * One entry of the gallery as the admin wants it after saving, in display order. `id` keeps an
 * existing image; `upload` takes the n-th file of this request. Existing images left out are removed.
 */
export interface GalleryEntry {
  id?: string;
  upload?: number;
  isPrimary?: boolean;
  altText?: string;
}

export const hotelImageSelect = { id: true, url: true, altText: true, sortOrder: true, isPrimary: true } satisfies Prisma.HotelImageSelect;

export const hotelImagesInclude = { orderBy: { sortOrder: "asc" }, select: hotelImageSelect } satisfies Prisma.Hotel$imagesArgs;

/** The type the bytes say the file is, from its signature; never trust the declared one alone. */
export function sniffImageType(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

/** Rejects a file whose bytes don't match an accepted type, whatever its name or declared type says. */
export function validateUploads(files: Express.Multer.File[]): void {
  for (const file of files) {
    const type = sniffImageType(file.buffer);
    if (!type || !IMAGE_TYPES[type]) {
      throw new ApiError(400, "UPLOAD_INVALID", `${file.originalname} is not a JPG, PNG or WebP image`);
    }
    if (file.size === 0) throw new ApiError(400, "UPLOAD_INVALID", `${file.originalname} is empty`);
  }
}

/** Keeps the existing gallery and appends the new files; used when the request names no order. */
export function defaultGallery(existingIds: string[], fileCount: number): GalleryEntry[] {
  return [...existingIds.map((id) => ({ id })), ...Array.from({ length: fileCount }, (_, upload) => ({ upload }))];
}

function filePathOf(url: string): string | null {
  if (!url.startsWith(`${UPLOADS_URL_PREFIX}/`)) return null;
  const relative = path.normalize(url.slice(UPLOADS_URL_PREFIX.length + 1));
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return path.join(UPLOADS_DIR, relative);
}

/** Best effort: a file that is already gone is not an error. */
export async function removeFiles(urls: string[]): Promise<void> {
  await Promise.all(
    urls.map(async (url) => {
      const file = filePathOf(url);
      if (!file) return;
      try {
        await unlink(file);
      } catch {
        // Already gone, or on a disk we can't touch; the row is what matters.
      }
    }),
  );
}

interface WrittenFile {
  url: string;
  mimeType: string;
  sizeBytes: number;
}

/** Writes a file under uploads/hotels/<hotelId>/ with a random name, keeping only its true extension. */
async function writeUpload(hotelId: string, file: Express.Multer.File): Promise<WrittenFile> {
  const mimeType = sniffImageType(file.buffer) ?? file.mimetype;
  const extension = IMAGE_TYPES[mimeType];
  if (!extension) throw new ApiError(400, "UPLOAD_INVALID", `${file.originalname} is not an accepted image`);
  const folder = path.join(UPLOADS_DIR, "hotels", hotelId);
  await mkdir(folder, { recursive: true });
  const name = `${randomUUID()}.${extension}`;
  await writeFile(path.join(folder, name), file.buffer, { flag: "wx" });
  return { url: `${UPLOADS_URL_PREFIX}/hotels/${hotelId}/${name}`, mimeType, sizeBytes: file.size };
}

export interface GalleryOutcome {
  /** Files to delete once the transaction has committed. */
  removedUrls: string[];
  /** Files written for this request, to delete if the transaction fails. */
  writtenUrls: string[];
}

/**
 * Makes the hotel's gallery match `plan`, inside the caller's transaction. New files are written to
 * disk first so a row never points at a missing file; the caller removes `writtenUrls` on rollback.
 */
export async function applyGallery(tx: Prisma.TransactionClient, hotelId: string, plan: GalleryEntry[], files: Express.Multer.File[]): Promise<GalleryOutcome> {
  if (plan.length > MAX_IMAGES_PER_HOTEL) throw new ApiError(400, "UPLOAD_INVALID", `A hotel can have at most ${MAX_IMAGES_PER_HOTEL} images`);
  const existing = await tx.hotelImage.findMany({ where: { hotelId }, select: { id: true, url: true } });
  const existingIds = new Set(existing.map((image) => image.id));
  const seenIds = new Set<string>();
  const seenUploads = new Set<number>();
  for (const entry of plan) {
    if (entry.id !== undefined) {
      if (!existingIds.has(entry.id) || seenIds.has(entry.id)) throw new ApiError(400, "INVALID_REQUEST", "The gallery names an image this hotel doesn't have");
      seenIds.add(entry.id);
    } else if (entry.upload !== undefined) {
      if (!files[entry.upload] || seenUploads.has(entry.upload)) throw new ApiError(400, "INVALID_REQUEST", "The gallery names an upload that wasn't sent");
      seenUploads.add(entry.upload);
    } else {
      throw new ApiError(400, "INVALID_REQUEST", "Each gallery entry needs an image id or an upload index");
    }
  }
  if (seenUploads.size !== files.length) throw new ApiError(400, "INVALID_REQUEST", "Every uploaded file must appear in the gallery");

  const primaryIndex = Math.max(0, plan.findIndex((entry) => entry.isPrimary));
  const removedUrls = existing.filter((image) => !seenIds.has(image.id)).map((image) => image.url);
  const writtenUrls: string[] = [];

  // Write files before touching rows; a failed write leaves the database as it was.
  const written = new Map<number, WrittenFile>();
  for (const entry of plan) {
    if (entry.upload === undefined) continue;
    const file = await writeUpload(hotelId, files[entry.upload]!);
    written.set(entry.upload, file);
    writtenUrls.push(file.url);
  }

  if (removedUrls.length > 0) await tx.hotelImage.deleteMany({ where: { hotelId, id: { notIn: [...seenIds] } } });
  // Clear the cover first so the one-primary index never sees two at once.
  await tx.hotelImage.updateMany({ where: { hotelId }, data: { isPrimary: false } });
  for (const [sortOrder, entry] of plan.entries()) {
    const isPrimary = sortOrder === primaryIndex;
    if (entry.id !== undefined) {
      await tx.hotelImage.update({ where: { id: entry.id }, data: { sortOrder, isPrimary, ...(entry.altText !== undefined && { altText: entry.altText || null }) } });
    } else {
      const file = written.get(entry.upload!)!;
      await tx.hotelImage.create({ data: { hotelId, url: file.url, mimeType: file.mimeType, sizeBytes: file.sizeBytes, sortOrder, isPrimary, altText: entry.altText || null } });
    }
  }
  return { removedUrls, writtenUrls };
}

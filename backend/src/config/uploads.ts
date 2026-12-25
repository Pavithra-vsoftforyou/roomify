import path from "node:path";
import { env } from "./env.js";

/** Absolute folder that holds uploaded files. Served read-only at /uploads. */
export const UPLOADS_DIR = path.resolve(process.cwd(), env.UPLOADS_DIR);

/** Public path prefix for everything under UPLOADS_DIR. */
export const UPLOADS_URL_PREFIX = "/uploads";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_HOTEL = 12;

/** Accepted image types and the extension each is stored with. */
export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

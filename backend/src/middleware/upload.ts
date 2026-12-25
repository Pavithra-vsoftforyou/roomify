import type { NextFunction, Request, RequestHandler, Response } from "express";
import multer, { MulterError } from "multer";
import path from "node:path";
import { IMAGE_EXTENSIONS, IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_IMAGES_PER_HOTEL } from "../config/uploads.js";
import { ApiError } from "../utils/api-error.js";

const MAX_MB = Math.round(MAX_IMAGE_BYTES / 1024 / 1024);

/**
 * Parses `multipart/form-data` with up to MAX_IMAGES_PER_HOTEL files in the `images` field, kept
 * in memory until the service has checked their bytes and written them to disk. Requests that are
 * not multipart (plain JSON) pass through untouched.
 */
const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_IMAGES_PER_HOTEL, fields: 40, fieldSize: 64 * 1024 },
  fileFilter(_req, file, done) {
    const extension = path.extname(file.originalname).slice(1).toLowerCase();
    if (!IMAGE_TYPES[file.mimetype] || !IMAGE_EXTENSIONS.has(extension)) {
      done(new ApiError(400, "UPLOAD_INVALID", `${file.originalname}: only JPG, JPEG, PNG and WebP images are accepted`));
      return;
    }
    done(null, true);
  },
}).array("images", MAX_IMAGES_PER_HOTEL);

function describe(error: MulterError): string {
  switch (error.code) {
    case "LIMIT_FILE_SIZE":
      return `Each image must be ${MAX_MB} MB or smaller`;
    case "LIMIT_FILE_COUNT":
    case "LIMIT_UNEXPECTED_FILE":
      return `Upload at most ${MAX_IMAGES_PER_HOTEL} images, in the "images" field`;
    default:
      return "The upload could not be read";
  }
}

export const hotelImages: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
  parser(req, res, (error: unknown) => {
    if (error instanceof MulterError) {
      next(new ApiError(400, "UPLOAD_INVALID", describe(error)));
      return;
    }
    next(error);
  });
};

/** The files multer attached to the request, in the order they were sent. */
export function uploadedFiles(req: Request): Express.Multer.File[] {
  return Array.isArray(req.files) ? req.files : [];
}

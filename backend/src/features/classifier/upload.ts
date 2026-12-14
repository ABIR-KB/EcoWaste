import { ApiError } from "../../lib/http.js";
import { prisma } from "../../lib/db.js";
import { classify } from "./service.js";
import type { ClassifyResponse } from "./types.js";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const PHOTO_ID = /^[a-z0-9]+$/i;

function mimeType(type: string): string {
  return type === "image/jpg" ? "image/jpeg" : type;
}

/** Saves an uploaded image in the database and returns the stub classification. */
export async function saveAndClassify(file: File): Promise<ClassifyResponse> {
  if (!IMAGE_TYPES.has(file.type)) {
    throw new ApiError(400, "Upload a JPG, PNG or WebP image");
  }

  if (file.size === 0) {
    throw new ApiError(400, "The image is empty");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(400, "Image must be 4 MB or smaller");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const photo = await prisma.photo.create({
    data: {
      data: bytes,
      mimeType: mimeType(file.type),
    },
  });

  const photoPath = `/api/uploads/${photo.id}`;
  const result = await classify(photoPath);

  return {
    photoPath,
    aiLabel: result.label,
    aiConfidence: result.confidence,
    stub: result.stub,
  };
}

/** Reads a previously uploaded image by its Photo id. */
export async function readUpload(id: string): Promise<{
  data: Buffer;
  contentType: string;
}> {
  if (!PHOTO_ID.test(id)) {
    throw new ApiError(404, "Image not found");
  }

  const photo = await prisma.photo.findUnique({ where: { id } });

  if (!photo) {
    throw new ApiError(404, "Image not found");
  }

  return {
    data: Buffer.from(photo.data),
    contentType: photo.mimeType,
  };
}

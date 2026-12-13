import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { ApiError } from "@/lib/http";
import { classify } from "./service";
import type { ClassifyResponse } from "./types";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const IMAGE_CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const SAFE_FILE_NAME = /^[a-z0-9-]+\.(jpe?g|png|webp)$/i;

/** Saves an uploaded image and returns the stub classification result. */
export async function saveAndClassify(file: File): Promise<ClassifyResponse> {
  const extension = IMAGE_TYPES[file.type];

  if (!extension) {
    throw new ApiError(400, "Upload a JPG, PNG or WebP image");
  }

  if (file.size === 0) {
    throw new ApiError(400, "The image is empty");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(400, "Image must be 5 MB or smaller");
  }

  await mkdir(UPLOAD_DIR, { recursive: true });

  const fileName = `${randomBytes(16).toString("hex")}.${extension}`;
  const filePath = path.join(UPLOAD_DIR, fileName);
  const bytes = Buffer.from(await file.arrayBuffer());

  await writeFile(filePath, bytes);

  const result = await classify(filePath);

  return {
    photoPath: `/api/uploads/${fileName}`,
    aiLabel: result.label,
    aiConfidence: result.confidence,
    stub: result.stub,
  };
}

/** Reads a previously uploaded image by its safe file name. */
export async function readUpload(fileName: string): Promise<{
  data: Buffer;
  contentType: string;
}> {
  if (!SAFE_FILE_NAME.test(fileName)) {
    throw new ApiError(404, "Image not found");
  }

  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  const contentType = IMAGE_CONTENT_TYPES[extension];

  if (!contentType) {
    throw new ApiError(404, "Image not found");
  }

  try {
    const data = await readFile(path.join(UPLOAD_DIR, fileName));
    return { data, contentType };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new ApiError(404, "Image not found");
    }

    throw error;
  }
}

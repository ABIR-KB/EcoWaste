import { File } from "node:buffer";

import { Router } from "express";
import multer from "multer";

import { saveAndClassify } from "../features/classifier/upload.js";
import { requireAuth } from "../lib/auth.js";
import { ApiError, asyncHandler } from "../lib/http.js";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_request, file, callback) => {
    if (!IMAGE_TYPES.has(file.mimetype)) {
      callback(new ApiError(400, "Upload a JPG, PNG or WebP image"));
      return;
    }

    callback(null, true);
  },
});

export const classifierRouter = Router();

classifierRouter.post(
  "/",
  requireAuth,
  upload.single("image"),
  asyncHandler(async (request, response) => {
    if (!request.file) {
      throw new ApiError(400, "Choose an image to upload");
    }

    // The service keeps its existing File-based validation and DB storage.
    const image = new File(
      [request.file.buffer],
      request.file.originalname,
      { type: request.file.mimetype },
    );
    const result = await saveAndClassify(image);

    response.json(result);
  }),
);

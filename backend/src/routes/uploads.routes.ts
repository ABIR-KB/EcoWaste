import { Router } from "express";

import { readUpload } from "../features/classifier/upload.js";
import { ApiError, asyncHandler } from "../lib/http.js";

export const uploadsRouter = Router();

uploadsRouter.get(
  "/:file",
  asyncHandler(async (request, response) => {
    const file = request.params.file;

    if (typeof file !== "string") {
      throw new ApiError(404, "Image not found");
    }

    const { data, contentType } = await readUpload(file);

    response
      .set({
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      })
      .send(data);
  }),
);

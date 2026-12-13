import { NextResponse } from "next/server";

import { saveAndClassify } from "@/features/classifier/upload";
import { requireAuth } from "@/lib/auth";
import { ApiError, route } from "@/lib/http";

export const POST = route(async (request) => {
  await requireAuth();

  const formData = await request.formData().catch(() => {
    throw new ApiError(400, "Expected form data");
  });
  const image = formData.get("image");

  if (!(image instanceof File)) {
    throw new ApiError(400, "Choose an image to upload");
  }

  const result = await saveAndClassify(image);

  return NextResponse.json(result);
});

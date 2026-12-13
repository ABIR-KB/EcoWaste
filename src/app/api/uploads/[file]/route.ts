import { readUpload } from "@/features/classifier/upload";
import { route } from "@/lib/http";

export const GET = route<{ file: string }>(async (_request, { params }) => {
  const { file } = await params;
  const { data, contentType } = await readUpload(file);

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
});

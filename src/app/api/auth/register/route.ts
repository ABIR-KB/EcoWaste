import { NextResponse } from "next/server";

import { registerSchema } from "@/features/auth/schema";
import { registerUser } from "@/features/auth/service";
import { route } from "@/lib/http";

export const POST = route(async (request) => {
  const input = registerSchema.parse(
    await request.json().catch(() => ({})),
  );
  const user = await registerUser(input);

  return NextResponse.json({ user }, { status: 201 });
});

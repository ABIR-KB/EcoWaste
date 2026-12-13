import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RouteContext<TParams> = {
  params: Promise<TParams>;
};

type RouteHandler<TParams> = (
  request: NextRequest,
  context: RouteContext<TParams>,
) => Promise<unknown>;

/**
 * Wraps a route handler so every endpoint throws ApiError for expected
 * failures and receives a consistent { error } payload.
 */
export function route<TParams = unknown>(handler: RouteHandler<TParams>) {
  return async (
    request: NextRequest,
    context: RouteContext<TParams>,
  ): Promise<NextResponse> => {
    try {
      const result = await handler(request, context);

      if (result instanceof Response) {
        return result as NextResponse;
      }

      return NextResponse.json(result ?? { ok: true });
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json(
          { error: error.message },
          { status: error.status },
        );
      }

      if (error instanceof ZodError) {
        return NextResponse.json(
          { error: error.issues[0]?.message ?? "Invalid request" },
          { status: 400 },
        );
      }

      console.error("Unhandled API error:", error);
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 },
      );
    }
  };
}

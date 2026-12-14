import type {
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";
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

type AsyncRequestHandler = (
  request: Request,
  response: Response,
  next: NextFunction,
) => Promise<unknown>;

/**
 * Wraps a route handler so rejected promises reach the error middleware.
 * Express 5 does this automatically; keeping the wrapper makes the contract
 * explicit and works for middleware too.
 */
export function asyncHandler(handler: AsyncRequestHandler): RequestHandler {
  return (request, response, next) => {
    handler(request, response, next).catch(next);
  };
}

function isBodyParserSyntaxError(error: unknown): boolean {
  return (
    error instanceof SyntaxError &&
    "status" in error &&
    (error as SyntaxError & { status?: number }).status === 400
  );
}

function isMulterError(error: unknown): error is Error & { code: string } {
  return error instanceof Error && error.name === "MulterError";
}

/**
 * Converts ApiError, zod validation errors, upload errors, and unexpected
 * failures into the same { error } payload the Next.js routes returned.
 */
export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  next: NextFunction,
): void {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ApiError) {
    response.status(error.status).json({ error: error.message });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: error.issues[0]?.message ?? "Invalid request",
    });
    return;
  }

  if (isMulterError(error)) {
    response.status(400).json({
      error:
        error.code === "LIMIT_FILE_SIZE"
          ? "Image must be 4 MB or smaller"
          : "Invalid upload",
    });
    return;
  }

  if (isBodyParserSyntaxError(error)) {
    response.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  console.error("Unhandled API error:", error);
  response.status(500).json({ error: "Internal server error" });
}

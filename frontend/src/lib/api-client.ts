export type ApiOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

function isRawBody(body: unknown): body is BodyInit {
  return (
    typeof body === "string" ||
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams
  );
}

async function request<T>(
  path: string,
  { body, headers: sourceHeaders, ...options }: ApiOptions = {},
): Promise<T> {
  const headers = new Headers(sourceHeaders);
  let payload: BodyInit | undefined;

  if (body !== undefined) {
    if (isRawBody(body)) {
      payload = body;
    } else {
      headers.set("Content-Type", "application/json");
      payload = JSON.stringify(body);
    }
  }

  const response = await fetch(path, {
    ...options,
    body: payload,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (
    response.status === 401 &&
    typeof window !== "undefined" &&
    window.location.pathname !== "/login"
  ) {
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.replace(`/login?next=${encodeURIComponent(next)}`);
    throw new ApiClientError(401, "Your session has expired");
  }

  const data = (await response.json().catch(() => null)) as
    | { error?: string }
    | T
    | null;

  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data && data.error
        ? data.error
        : response.statusText || "Request failed";

    throw new ApiClientError(response.status, message);
  }

  return data as T;
}

export const apiClient = {
  get<T>(path: string, options?: ApiOptions) {
    return request<T>(path, { ...options, method: "GET" });
  },
  post<T>(path: string, body?: unknown, options?: ApiOptions) {
    return request<T>(path, { ...options, method: "POST", body });
  },
  patch<T>(path: string, body?: unknown, options?: ApiOptions) {
    return request<T>(path, { ...options, method: "PATCH", body });
  },
  put<T>(path: string, body?: unknown, options?: ApiOptions) {
    return request<T>(path, { ...options, method: "PUT", body });
  },
  delete<T>(path: string, options?: ApiOptions) {
    return request<T>(path, { ...options, method: "DELETE" });
  },
};

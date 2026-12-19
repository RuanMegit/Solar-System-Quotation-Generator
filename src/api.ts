// One place that talks to the backend.
// Paths are relative ("/api/..."): in development Vite proxies them to the
// Express server (see vite.config.ts), so the browser sees a single origin and
// the httpOnly login cookie is sent automatically - no CORS, no token handling.

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
}

async function request(path: string, options: RequestOptions = {}) {
  const { method = "GET", body } = options;

  let response: Response;

  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Could not connect to the backend. Please try again.",
      0,
    );
  }

  if (!response.ok) {
    // The backend always answers errors as { message: "..." }.
    const data = await response.json().catch(() => null);
    throw new ApiError(
      data?.message || `Request failed (${response.status}).`,
      response.status,
    );
  }

  return response;
}

// For JSON endpoints.
export async function api<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await request(path, options);
  return (await response.json()) as T;
}

// For the PDF endpoints.
export async function apiBlob(path: string): Promise<Blob> {
  const response = await request(path);
  return response.blob();
}

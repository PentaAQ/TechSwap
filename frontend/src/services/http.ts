// Shared fetch helpers used by both the Rails (auth/community) and Django
// (catalog/transactions) clients. The auth token is stored centrally in
// memory + localStorage so both clients automatically pick it up.

const TOKEN_STORAGE_KEY = "techswap:authToken";

let inMemoryToken: string | null = null;

export function getAuthToken(): string | null {
  if (inMemoryToken) return inMemoryToken;
  try {
    inMemoryToken = localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    inMemoryToken = null;
  }
  return inMemoryToken;
}

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Storage is unavailable (private mode); the in-memory copy still works.
  }
}

export class ApiError extends Error {
  status: number;
  details?: string[];
  constructor(message: string, status: number, details?: string[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  body?: unknown;
  signal?: AbortSignal;
  skipAuth?: boolean;
  formData?: FormData;
  headers?: Record<string, string>;
}

const ERROR_ES: Record<string, string> = {
  "Authentication required.": "Debes iniciar sesión.",
  "Authentication required to publish a listing.": "Debes iniciar sesión para publicar.",
  "Only sellers can publish listings.": "Solo vendedores pueden publicar.",
  "Only buyers can initiate purchases.": "Solo compradores pueden comprar.",
};

function translateError(message: string): string {
  if (ERROR_ES[message]) return ERROR_ES[message];
  if (message.startsWith("La ventana de verificación")) return message;
  if (message.includes("diagnosticScreenshots")) {
    return "Debes incluir al menos una captura diagnóstica.";
  }
  if (message.includes("galleryUrls")) {
    return "Debes incluir al menos una foto del producto.";
  }
  return message;
}

export async function request<T>(baseUrl: string, path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.body !== undefined && !options.formData) {
    headers["Content-Type"] = "application/json";
  }
  if (!options.skipAuth) {
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  if (options.headers) Object.assign(headers, options.headers);

  const url = `${baseUrl.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    method: options.method ?? "GET",
    headers,
    body:
      options.formData !== undefined
        ? options.formData
        : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
    signal: options.signal,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const obj = (data && typeof data === "object" ? (data as Record<string, unknown>) : {}) as {
      error?: string;
      detail?: string | string[];
      details?: string[];
    };
    const detail = Array.isArray(obj.detail) ? obj.detail[0] : obj.detail;
    const message = translateError(
      obj.error || (typeof detail === "string" ? detail : undefined) || `Error HTTP ${res.status}`,
    );
    throw new ApiError(message, res.status, obj.details);
  }

  return data as T;
}

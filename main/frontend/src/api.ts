import type { Category, Listing, ListingInput, ListingPage, User } from "./types.ts";

// Unset in local dev → talk to the backend on :8080.
// Set to "" (empty) when the backend serves this app itself → same-origin requests.
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080"
).replace(/\/+$/, "");

/** Fired when a request gets 401 so the app can return to the login screen. */
export const SESSION_EXPIRED_EVENT = "swapshop:session-expired";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);

  // FormData must set its own multipart boundary, so only add JSON headers for JSON.
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: "include",
      headers,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }

  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  if (!response.ok) {
    const body = data as { message?: string; error?: string };
    const message = body.message || body.error || `Request failed (${response.status})`;

    // A 401 outside the auth endpoints means the session ended.
    if (response.status === 401 && !endpoint.startsWith("/api/auth/")) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    throw new ApiError(message, response.status);
  }

  return data as T;
}

// ------------------------------------------------------------------ auth

export function registerUser(input: { name: string; email: string; password: string }) {
  return request<User>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function loginUser(input: { email: string; password: string }) {
  return request<User>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getCurrentUser() {
  return request<User>("/api/auth/me");
}

export function logoutUser() {
  return request<{ message: string }>("/api/auth/logout", { method: "POST" });
}

// ------------------------------------------------------------- listings

export function getCategories() {
  return request<Category[]>("/api/categories");
}

export function getListings(params: { page?: number; keyword?: string; categoryId?: string }) {
  const query = new URLSearchParams({ page: String(params.page ?? 0) });
  if (params.keyword?.trim()) query.set("keyword", params.keyword.trim());
  if (params.categoryId) query.set("categoryId", params.categoryId);
  return request<ListingPage>(`/api/listings?${query}`);
}

export function getListing(id: number | string) {
  return request<Listing>(`/api/listings/${encodeURIComponent(id)}`);
}

export function getMyListings() {
  return request<Listing[]>("/api/listings/mine");
}

function toFormData(input: ListingInput): FormData {
  const formData = new FormData();
  formData.append("title", input.title.trim());
  formData.append("description", input.description.trim());
  formData.append("price", input.price);
  formData.append("categoryId", input.categoryId);
  if (input.image) formData.append("image", input.image);
  return formData;
}

export function createListing(input: ListingInput) {
  return request<Listing>("/api/listings", { method: "POST", body: toFormData(input) });
}

export function updateListing(id: number, input: ListingInput) {
  return request<Listing>(`/api/listings/${id}`, { method: "PUT", body: toFormData(input) });
}

export function setListingSold(id: number, sold: boolean) {
  return request<Listing>(`/api/listings/${id}/sold`, {
    method: "PATCH",
    body: JSON.stringify({ sold }),
  });
}

export function deleteListing(id: number) {
  return request<{ message: string }>(`/api/listings/${id}`, { method: "DELETE" });
}

// --------------------------------------------------------------- helpers

/** Turns "/uploads/x.jpg" from the API into a full URL. */
export function imageUrl(imagePath: string | null | undefined): string {
  if (!imagePath) return "";
  if (/^https?:\/\//.test(imagePath)) return imagePath;
  return `${API_BASE_URL}/${imagePath.replace(/^\/+/, "")}`;
}

export function formatPrice(price: number | string): string {
  return Number(price).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

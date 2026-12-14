// Empty in Docker (same origin, nginx forwards to the API)
const BASE_URL = import.meta.env.VITE_API_URL ?? "";

export interface Link {
  id: string;
  code: string;
  shortUrl: string;
  originalUrl: string;
  expiresAt: string | null;
  createdAt: string;
  totalClicks: number;
}

export interface Count {
  name: string;
  count: number;
}

export interface Stats {
  totalClicks: number;
  clicksPerDay: { date: string; count: number }[];
  referrers: Count[];
  browsers: Count[];
  devices: Count[];
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = localStorage.getItem("token");
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  // 204 (delete) has no body
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, data?.error ?? "Something went wrong");
  }
  return data as T;
}

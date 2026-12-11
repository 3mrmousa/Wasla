const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

export interface CallRoom {
  id: string;
  code: string;
  status: "WAITING" | "ACTIVE" | "CLOSED";
  createdAt: string;
  expiresAt: string;
  endedAt: string | null;
}

// interface ApiResponse<T> {
//   status: boolean;
//   message: string;
//   data: T;
// }

const request = async <T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> => {
  const url = `${BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.message || "Request failed");
  }

  return body.data as T;
};

export const createRoom = () =>
  request<CallRoom>("/api/rooms", { method: "POST" });

export const getRoomByCode = (code: string) =>
  request<CallRoom>(`/api/rooms/${code}`);

export const closeRoom = (code: string) =>
  request<CallRoom>(`/api/rooms/${code}/close`, { method: "PATCH" });

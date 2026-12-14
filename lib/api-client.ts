export interface ApiEnvelope<T> { ok: boolean; data?: T; error?: { code: string; message: string; details?: unknown }; meta?: Record<string, unknown>; }
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: "include", headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) }, ...init });
  const body = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !body?.ok) throw new Error(body?.error?.message ?? `Request failed (${res.status})`);
  return body.data as T;
}
export const apiGet = <T>(path: string) => api<T>(path);
export const apiPost = <T>(path: string, payload: unknown) => api<T>(path, { method: "POST", body: JSON.stringify(payload) });
export const apiPatch = <T>(path: string, payload: unknown) => api<T>(path, { method: "PATCH", body: JSON.stringify(payload) });
export const apiDelete = <T>(path: string) => api<T>(path, { method: "DELETE" });

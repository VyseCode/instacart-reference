import { escapeRegex } from "./pagination";
export function searchRegex(q: string): RegExp {
  const clean = q.trim().slice(0, 100);
  return new RegExp(escapeRegex(clean), "i");
}
export function cleanQuery(q: string | null | undefined): string { return (q ?? "").trim().slice(0, 100); }

export function normalizeApiBase(value) {
  const base = typeof value === "string" && value.trim() ? value.trim() : "/api";
  return base.replace(/\/+$/, "") || "/api";
}

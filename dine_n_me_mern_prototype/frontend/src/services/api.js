import { normalizeApiBase } from "../utils/apiBase";

export const API_BASE = normalizeApiBase(import.meta.env.VITE_API_BASE);
const normalizedApiBase = API_BASE;

function mapFoodImage(item) {
  if (!item || typeof item.image !== "string" || !item.image.startsWith("/api/food-images/")) return item;
  return { ...item, image: `${normalizedApiBase}${item.image.slice(4)}` };
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: options.signal || controller.signal,
      credentials: "include",
      headers: {
        ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
    return data;
  } catch (error) {
    if (error.name === "AbortError" && !options.signal?.aborted) {
      throw new Error("The server took too long to respond. Please try again.");
    }
    if (error instanceof TypeError) {
      throw new Error("Could not reach the restaurant server. Check your connection and try again.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}
export const api = {
  getRestaurant: () => request("/restaurant"),
  getCategories: () => request("/categories"),
  getMenu: (category = "All", search = "") => {
    const params = new URLSearchParams();
    if (category && category !== "All") params.set("category", category);
    if (search.trim()) params.set("q", search.trim());
    const query = params.toString();
    return request(`/menu${query ? `?${query}` : ""}`).then((items) => items.map(mapFoodImage));
  },
  getMenuItem: (id) => request(`/menu/${encodeURIComponent(id)}`).then(mapFoodImage),
  checkoutPreview: (payload) => request("/checkout/preview", { method: "POST", body: JSON.stringify(payload) }),
  createOrder: (payload) => request("/orders", { method: "POST", body: JSON.stringify(payload) }),
  getOrder: (id, trackingToken) => request(`/orders/${encodeURIComponent(id)}`, { headers: { "X-Order-Tracking-Token": trackingToken || "" } }),
  getPaymentOptions: () => request("/payment-options"),
  createPayHereCheckout: (payload) => request("/payments/payhere/checkout", { method: "POST", body: JSON.stringify(payload) })
};
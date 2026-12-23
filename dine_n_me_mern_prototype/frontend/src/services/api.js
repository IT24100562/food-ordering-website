const API_BASE =
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }
  return data;
}

export const api = {
  getRestaurant: () => request("/restaurant"),
  getCategories: () => request("/categories"),
  getMenu: (category = "All") =>
    request(`/menu${category && category !== "All" ? `?category=${encodeURIComponent(category)}` : ""}`),
  getMenuItem: (id) => request(`/menu/${encodeURIComponent(id)}`),
  checkoutPreview: (payload) =>
    request("/checkout/preview", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  createOrder: (payload) =>
    request("/orders", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  getOrder: (id) => request(`/orders/${encodeURIComponent(id)}`)
};

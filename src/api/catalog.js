import { apiRequest } from "./client";

export async function fetchPublicSettings() {
  return apiRequest("/api/settings/public", { skipAuth: true });
}

export async function fetchCategories() {
  const data = await apiRequest("/api/categories", { skipAuth: true });
  return data?.categories || [];
}

export async function fetchProducts(params = {}) {
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.search) query.set("search", params.search);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  const data = await apiRequest(`/api/products${suffix}`, { skipAuth: true });
  return data?.products || [];
}

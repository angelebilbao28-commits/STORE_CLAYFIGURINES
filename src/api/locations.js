import { apiRequest } from "./client";

export async function fetchProvinces() {
  const data = await apiRequest("/api/locations/provinces", { skipAuth: true });
  return data?.provinces || [];
}

export async function fetchCitiesByProvince(provinceCode) {
  if (!provinceCode) return [];
  const data = await apiRequest(
    `/api/locations/provinces/${encodeURIComponent(provinceCode)}/cities`,
    { skipAuth: true }
  );
  return data?.cities || [];
}

export async function fetchBarangaysByCity(cityCode) {
  if (!cityCode) return [];
  const data = await apiRequest(
    `/api/locations/cities/${encodeURIComponent(cityCode)}/barangays`,
    { skipAuth: true }
  );
  return data?.barangays || [];
}

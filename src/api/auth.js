import { apiRequest } from "./client";
import { fileToBase64 } from "./orders";

export function signupAccount(payload) {
  return apiRequest("/api/auth/signup", {
    method: "POST",
    body: payload,
    skipAuth: true,
  });
}

export function loginAccount({ email, password }) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: { email, password },
    skipAuth: true,
  });
}

export function logoutAccount() {
  return apiRequest("/api/auth/logout", {
    method: "POST",
  });
}

export function fetchCurrentUser() {
  return apiRequest("/api/auth/me");
}

export function updateCurrentUser(payload) {
  return apiRequest("/api/auth/me", {
    method: "PUT",
    body: payload,
  });
}

export async function uploadCustomerAvatar(file) {
  const dataBase64 = await fileToBase64(file);
  return apiRequest("/api/auth/avatar", {
    method: "POST",
    body: {
      fileName: file.name,
      contentType: file.type,
      dataBase64,
    },
  });
}

export function fetchGoogleAuthUrl(redirectTo) {
  const query = redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : "";
  return apiRequest(`/api/auth/google${query}`, { skipAuth: true });
}

export function exchangeGoogleCode(code) {
  return apiRequest("/api/auth/google/exchange", {
    method: "POST",
    body: { code },
    skipAuth: true,
  });
}

export function requestPasswordReset(email) {
  return apiRequest("/api/auth/forgot-password", {
    method: "POST",
    body: { email },
    skipAuth: true,
  });
}

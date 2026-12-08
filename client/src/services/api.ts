import axios from "axios";

const rawApiUrl = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "/api"
).trim();

export const API_BASE_URL = rawApiUrl.replace(/\/+$/, "") || "/api";

export const BACKEND_ORIGIN = /^https?:\/\//i.test(API_BASE_URL)
  ? API_BASE_URL.replace(/\/api$/i, "")
  : "";

export const AUTH_TOKEN_KEY = "merchant_auth_token";
export const AUTH_EXPIRED_EVENT = "merchant:auth-expired";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const code = error.response.data?.code as string | undefined;
      if (code === "TOKEN_EXPIRED" || code === "INVALID_TOKEN" || code === "ACCOUNT_NOT_FOUND") {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        window.dispatchEvent(
          new CustomEvent(AUTH_EXPIRED_EVENT, {
            detail: { message: error.response.data?.error || "Session expired. Please log in again." },
          })
        );
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = "Something went wrong."): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.error;
    if (typeof msg === "string" && msg.trim()) {
      return msg;
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

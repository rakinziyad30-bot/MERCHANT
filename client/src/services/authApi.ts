import { api } from "./api";
import type { User, UserRole } from "../types";

export interface AuthResponse {
  token: string;
  user: User;
}

export async function registerRequest(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
}): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/register", payload);
  return data;
}

export async function loginRequest(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/login", payload);
  return data;
}

export async function fetchCurrentUser(): Promise<User> {
  const { data } = await api.get<{ user: User }>("/auth/me");
  return data.user;
}

export async function logoutRequest(): Promise<void> {
  await api.post("/auth/logout");
}

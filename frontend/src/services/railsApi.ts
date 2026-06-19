// Wrapper around the Rails community service.
// Owns: auth (signup/login/me), users, forum threads, hardware requests.
import type { ForumThread, HardwareRequest, User, UserRole } from "../types";
import { request, setAuthToken } from "./http";

const BASE = (import.meta.env.VITE_RAILS_URL ?? (import.meta.env.DEV ? "" : "http://localhost:3001")) as string;

interface AuthResponse {
  token: string;
  user: User;
}

export async function login(email: string, password: string): Promise<User> {
  const res = await request<AuthResponse>(BASE, "/api/v1/auth/login", {
    method: "POST",
    body: { email, password },
    skipAuth: true,
  });
  setAuthToken(res.token);
  return res.user;
}

export async function signup(
  username: string,
  email: string,
  password: string,
  role: UserRole,
): Promise<User> {
  const res = await request<AuthResponse>(BASE, "/api/v1/auth/signup", {
    method: "POST",
    body: { username, email, password, role },
    skipAuth: true,
  });
  setAuthToken(res.token);
  return res.user;
}

export async function me(): Promise<User> {
  return request<User>(BASE, "/api/v1/auth/me");
}

export function logout(): void {
  setAuthToken(null);
}

export async function fetchUser(username: string): Promise<User> {
  return request<User>(BASE, `/api/v1/users/${encodeURIComponent(username)}`);
}

export async function updateUser(username: string, payload: Partial<User>): Promise<User> {
  return request<User>(BASE, `/api/v1/users/${encodeURIComponent(username)}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function fetchForumThreads(): Promise<ForumThread[]> {
  return request<ForumThread[]>(BASE, "/api/v1/forum/threads");
}

export async function createForumThread(payload: {
  title: string;
  body: string;
  category: ForumThread["category"];
  tags: string[];
}): Promise<ForumThread> {
  return request<ForumThread>(BASE, "/api/v1/forum/threads", {
    method: "POST",
    body: payload,
  });
}

export async function upvoteThread(id: string): Promise<ForumThread> {
  return request<ForumThread>(BASE, `/api/v1/forum/threads/${encodeURIComponent(id)}/upvote`, {
    method: "PATCH",
  });
}

export async function fetchHardwareRequests(): Promise<HardwareRequest[]> {
  return request<HardwareRequest[]>(BASE, "/api/v1/requests");
}

export async function createHardwareRequest(payload: {
  title: string;
  description: string;
  requestedSpecs: { label: string; value: string }[];
  budgetMax: number;
}): Promise<HardwareRequest> {
  return request<HardwareRequest>(BASE, "/api/v1/requests", {
    method: "POST",
    body: payload,
  });
}

export async function updateHardwareRequest(
  id: string,
  payload: Partial<HardwareRequest>,
): Promise<HardwareRequest> {
  return request<HardwareRequest>(BASE, `/api/v1/requests/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
  });
}

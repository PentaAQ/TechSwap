// Thin auth layer that talks to the Rails identity service.
// View permissions (which role can access which page) stay client-side
// because they're purely presentation logic.
import type { User, UserRole, View } from "../types";
import * as railsApi from "../services/railsApi";
import { ApiError } from "../services/http";

export type AuthResult =
  | { ok: true; user: User }
  | { ok: false; error: string };

function describeError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.details && err.details.length > 0) return err.details.join(", ");
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return "No pudimos completar la operación.";
}

function validateLoginInput(email: string, password: string): string | null {
  const e = email.trim();
  if (!e || !password) return "Ingresa correo y contraseña.";
  if (!e.includes("@")) return "Ingresa un correo electrónico válido.";
  return null;
}

function validateSignupInput(
  username: string,
  email: string,
  password: string,
): string | null {
  if (username.trim().length < 3) {
    return "El nombre de usuario debe tener al menos 3 caracteres.";
  }
  if (!email.trim().includes("@")) {
    return "Ingresa un correo electrónico válido.";
  }
  if (password.length < 6) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  return null;
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const inputError = validateLoginInput(email, password);
  if (inputError) return { ok: false, error: inputError };
  try {
    const user = await railsApi.login(email.trim().toLowerCase(), password);
    return { ok: true, user };
  } catch (err) {
    return { ok: false, error: describeError(err) };
  }
}

export async function signup(
  username: string,
  email: string,
  password: string,
  role: UserRole,
): Promise<AuthResult> {
  const inputError = validateSignupInput(username, email, password);
  if (inputError) return { ok: false, error: inputError };
  try {
    const user = await railsApi.signup(
      username.trim(),
      email.trim().toLowerCase(),
      password,
      role,
    );
    return { ok: true, user };
  } catch (err) {
    return { ok: false, error: describeError(err) };
  }
}

/**
 * Used by the "Conectar con GitHub / LinkedIn" demo buttons. We don't ship a
 * real OAuth flow yet, so we log into the corresponding demo account.
 */
export async function oauthMockLogin(role: UserRole): Promise<AuthResult> {
  const email = role === "seller" ? "hexcore@techswap.dev" : "buyer@techswap.dev";
  return login(email, "demo1234");
}

/** Restore the session on app boot if a JWT is in localStorage. */
export async function restoreSession(): Promise<User | null> {
  try {
    return await railsApi.me();
  } catch {
    railsApi.logout();
    return null;
  }
}

export function logout(): void {
  railsApi.logout();
}

const BUYER_VIEWS: View[] = [
  "marketplace",
  "product",
  "auth",
  "profile",
  "forum",
  "demand",
  "transactions",
];

const SELLER_VIEWS: View[] = [
  "seller-home",
  "auth",
  "profile",
  "create-listing",
  "my-listings",
  "sales-panel",
  "transactions",
  "demand",
  "forum",
  "product",
];

const PUBLIC_VIEWS: View[] = ["marketplace", "product", "auth", "forum", "demand"];

export function isViewAllowed(view: View, user: User | null): boolean {
  if (!user) return PUBLIC_VIEWS.includes(view);
  return user.role === "buyer"
    ? BUYER_VIEWS.includes(view)
    : SELLER_VIEWS.includes(view);
}

export function defaultViewForRole(role: UserRole): View {
  return role === "buyer" ? "marketplace" : "seller-home";
}

export function roleLabel(role: UserRole): string {
  return role === "buyer" ? "Comprador" : "Vendedor";
}

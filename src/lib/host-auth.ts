import crypto from "node:crypto";
import { cookies } from "next/headers";
import { ensureHostSchema } from "@/lib/host-db";
import {
  cookieOptions,
  normalizeEmail,
  sealToken,
  timingSafeEqualStr,
  unsealToken,
} from "@/lib/otp";

export const HOST_SESSION_COOKIE = "tripistry_host_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export type AppRole = "CUSTOMER" | "HOST" | "EARNER" | "ADMIN";

export function normalizeAppRole(role: string | undefined | null): AppRole {
  const upper = (role || "").trim().toUpperCase();
  if (upper === "ADMIN" || upper === "SUPER_ADMIN") return "ADMIN";
  if (upper === "HOST") return "HOST";
  if (upper === "EARNER") return "EARNER";
  return "CUSTOMER";
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: AppRole;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derivedHex = crypto.scryptSync(password, salt, 64).toString("hex");
  return timingSafeEqualStr(derivedHex, expectedHex);
}

export function createRawToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString("base64url");
  const hash = hashRawToken(raw);
  return { raw, hash };
}

export function hashRawToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export async function setSessionCookie(payload: {
  userId: string;
  email: string;
  role: AppRole | "customer" | "host" | "earner" | "super_admin";
}) {
  const store = await cookies();
  const normalizedRole = normalizeAppRole(payload.role);
  const token = sealToken<SessionPayload>({
    userId: payload.userId,
    email: normalizeEmail(payload.email),
    role: normalizedRole,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  });
  store.set(HOST_SESSION_COOKIE, token, cookieOptions(SESSION_TTL_SECONDS));
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(HOST_SESSION_COOKIE, "", cookieOptions(0));
}

export async function getSessionUser(): Promise<SessionPayload | null> {
  const store = await cookies();
  const raw = store.get(HOST_SESSION_COOKIE)?.value;
  const session = unsealToken<SessionPayload>(raw);
  if (!session || !session.userId || !session.email || !session.role) {
    return null;
  }
  if (Date.now() > session.exp) return null;

  const normalizedRole = normalizeAppRole(session.role);
  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    email: string;
    role: string;
    account_status: string;
  }>(
    "SELECT id, email, role, account_status FROM app_users WHERE id = $1 LIMIT 1",
    [session.userId]
  );
  const row = res.rows[0];
  if (row) {
    if (row.account_status === "suspended") return null;
    return {
      userId: row.id,
      email: row.email,
      role: normalizeAppRole(row.role),
      exp: session.exp,
    };
  }

  // Fallback for CMS-only admin session tokens if not yet in app_users
  if (normalizedRole === "ADMIN") {
    return {
      userId: session.userId,
      email: normalizeEmail(session.email),
      role: "ADMIN",
      exp: session.exp,
    };
  }

  return null;
}

export async function requireHostSession(): Promise<SessionPayload | null> {
  const session = await getSessionUser();
  if (!session || session.role !== "HOST") return null;
  return session;
}

export async function requireApprovedHostSession(): Promise<
  | { ok: true; session: SessionPayload; profileId: string }
  | { ok: false; status: 401 | 403; error: string }
> {
  const session = await requireHostSession();
  if (!session) {
    return { ok: false, status: 401, error: "Unauthorized. Please sign in as a host." };
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{ id: string; status: string; rejection_reason: string | null }>(
    "SELECT id, status, rejection_reason FROM host_profiles WHERE user_id = $1 LIMIT 1",
    [session.userId]
  );
  const profile = res.rows[0];
  if (!profile) {
    return { ok: false, status: 403, error: "Host profile not found." };
  }
  if (profile.status !== "approved") {
    const reasonText =
      profile.status === "rejected" && profile.rejection_reason
        ? ` Reason: ${profile.rejection_reason}`
        : "";
    return {
      ok: false,
      status: 403,
      error: `Your host account is currently ${profile.status.replace("_", " ")}. Only approved hosts can manage properties.${reasonText}`,
    };
  }

  return { ok: true, session, profileId: profile.id };
}

export async function requireEarnerSession(): Promise<SessionPayload | null> {
  const session = await getSessionUser();
  if (!session || session.role !== "EARNER") return null;
  return session;
}

export async function requireApprovedEarnerSession(): Promise<
  | { ok: true; session: SessionPayload; profileId: string; referralCode: string }
  | { ok: false; status: 401 | 403; error: string }
> {
  const session = await requireEarnerSession();
  if (!session) {
    return { ok: false, status: 401, error: "Unauthorized. Please sign in as an earner." };
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    referral_code: string;
    status: string;
    rejection_reason: string | null;
  }>(
    "SELECT id, referral_code, status, rejection_reason FROM earner_profiles WHERE user_id = $1 LIMIT 1",
    [session.userId]
  );
  const profile = res.rows[0];
  if (!profile) {
    return { ok: false, status: 403, error: "Earner profile not found." };
  }
  if (profile.status !== "approved") {
    const reasonText =
      profile.status === "rejected" && profile.rejection_reason
        ? ` Reason: ${profile.rejection_reason}`
        : "";
    return {
      ok: false,
      status: 403,
      error: `Your earner account is currently ${profile.status.replace("_", " ")}. Only approved earners can generate affiliate links or earn commissions.${reasonText}`,
    };
  }

  return { ok: true, session, profileId: profile.id, referralCode: profile.referral_code };
}

export async function requireAdminSession(): Promise<SessionPayload | null> {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") return null;
  return session;
}

export const requireSuperAdminSession = requireAdminSession;

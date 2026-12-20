import crypto from "node:crypto";

export const HOST_OTP_COOKIE = "tripistry_host_otp";
export const HOST_VERIFIED_COOKIE = "tripistry_host_verified";

export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
export const MAX_OTP_ATTEMPTS = 5;
export const VERIFIED_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface OtpChallengePayload {
  email: string;
  exp: number;
  issuedAt: number;
  nonce: string;
  otpHash: string;
  attemptsLeft: number;
}

export interface VerifiedEmailPayload {
  email: string;
  verifiedAt: number;
  exp: number;
}

function getOtpSecret(): string {
  const secret =
    process.env.PAYLOAD_SECRET ||
    process.env.PREVIEW_SECRET ||
    "dev-only-otp-fallback-secret-change-me";
  return crypto.createHash("sha256").update(`tripistry-otp:${secret}`).digest("hex");
}

function signString(data: string): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(data)
    .digest("base64url");
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtp(
  email: string,
  otp: string,
  exp: number,
  nonce: string
): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(`${normalizeEmail(email)}|${otp}|${exp}|${nonce}`)
    .digest("hex");
}

export function sealToken<T extends object>(payload: T): string {
  const jsonB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signString(jsonB64);
  return `${jsonB64}.${sig}`;
}

export function unsealToken<T>(token: string | undefined | null): T | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [jsonB64, sig] = parts;
  if (!jsonB64 || !sig) return null;
  const expectedSig = signString(jsonB64);
  if (!timingSafeEqualStr(sig, expectedSig)) return null;
  try {
    return JSON.parse(Buffer.from(jsonB64, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: Boolean(process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")),
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

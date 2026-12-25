import { NextResponse } from "next/server";

export interface RateLimitPolicy {
  /** Unique bucket prefix per endpoint group */
  bucket: string;
  /** Maximum requests allowed within the window */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
  /** Optional custom error message */
  message?: string;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

const GLOBAL_STORE_KEY = "__tripistryRateLimitStore" as const;
const MAX_STORE_SIZE = 10_000;

function getStore(): Map<string, BucketEntry> {
  const g = globalThis as unknown as Record<string, Map<string, BucketEntry> | undefined>;
  if (!g[GLOBAL_STORE_KEY]) {
    g[GLOBAL_STORE_KEY] = new Map<string, BucketEntry>();
  }
  return g[GLOBAL_STORE_KEY];
}

function pruneExpired(store: Map<string, BucketEntry>, now: number): void {
  if (store.size < MAX_STORE_SIZE) return;
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
}

/**
 * Extract the client IP address from reverse-proxy headers (Nginx / Cloudflare).
 */
export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }

  return "unknown";
}

/**
 * Check and increment a rate-limit counter for an arbitrary key.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): RateLimitResult {
  const store = getStore();
  pruneExpired(store, now);

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - 1),
      resetAt,
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

/**
 * Enforce a rate-limit policy on an incoming Request.
 * Returns a 429 NextResponse when exceeded, or null when allowed.
 */
export function enforceRateLimit(
  request: Request,
  policy: RateLimitPolicy,
  identifier?: string
): NextResponse | null {
  const ip = getClientIp(request);
  const key = identifier
    ? `${policy.bucket}:${ip}:${identifier}`
    : `${policy.bucket}:${ip}`;

  const result = checkRateLimit(key, policy.limit, policy.windowMs);
  if (result.allowed) {
    return null;
  }

  const message =
    policy.message ||
    `Too many requests. Please try again in ${result.retryAfterSeconds} seconds.`;

  return NextResponse.json(
    { error: message, retryAfterSeconds: result.retryAfterSeconds },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
      },
    }
  );
}

/**
 * Clear all rate-limit buckets (intended for unit tests).
 */
export function resetRateLimitStore(): void {
  getStore().clear();
}

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

export const RATE_LIMIT_POLICIES = {
  authLogin: {
    bucket: "auth-login",
    limit: 10,
    windowMs: FIFTEEN_MINUTES_MS,
    message: "Too many login attempts. Please wait 15 minutes and try again.",
  },
  authRegister: {
    bucket: "auth-register",
    limit: 5,
    windowMs: FIFTEEN_MINUTES_MS,
    message: "Too many registration attempts. Please try again later.",
  },
  otpSend: {
    bucket: "otp-send",
    limit: 5,
    windowMs: FIFTEEN_MINUTES_MS,
    message: "Too many verification code requests. Please wait before trying again.",
  },
  otpVerify: {
    bucket: "otp-verify",
    limit: 10,
    windowMs: FIFTEEN_MINUTES_MS,
    message: "Too many verification attempts. Please request a new code later.",
  },
  passwordReset: {
    bucket: "password-reset",
    limit: 5,
    windowMs: FIFTEEN_MINUTES_MS,
    message: "Too many password reset requests. Please try again later.",
  },
  contactInquiry: {
    bucket: "contact-inquiry",
    limit: 5,
    windowMs: FIFTEEN_MINUTES_MS,
    message: "Too many contact submissions. Please try again in a few minutes.",
  },
  clickTracking: {
    bucket: "affiliate-click",
    limit: 120,
    windowMs: 60 * 1000,
    message: "Too many referral redirects. Please try again shortly.",
  },
  checkoutOrder: {
    bucket: "checkout-order",
    limit: 20,
    windowMs: FIFTEEN_MINUTES_MS,
    message: "Too many checkout attempts. Please wait a few minutes and try again.",
  },
} as const satisfies Record<string, RateLimitPolicy>;

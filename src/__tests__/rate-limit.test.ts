import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  enforceRateLimit,
  getClientIp,
  RATE_LIMIT_POLICIES,
  resetRateLimitStore,
} from "@/lib/rate-limit";

describe("Rate Limiting Helpers", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("extracts client IP from proxy headers in priority order", () => {
    const cfReq = new Request("https://tech.tripistry.in/api/auth/login", {
      headers: {
        "cf-connecting-ip": "203.0.113.1",
        "x-real-ip": "203.0.113.2",
        "x-forwarded-for": "203.0.113.3, 10.0.0.1",
      },
    });
    expect(getClientIp(cfReq)).toBe("203.0.113.1");

    const nginxReq = new Request("https://tech.tripistry.in/api/auth/login", {
      headers: {
        "x-real-ip": "203.0.113.2",
        "x-forwarded-for": "203.0.113.3, 10.0.0.1",
      },
    });
    expect(getClientIp(nginxReq)).toBe("203.0.113.2");

    const xffReq = new Request("https://tech.tripistry.in/api/auth/login", {
      headers: { "x-forwarded-for": "198.51.100.42, 10.0.0.1" },
    });
    expect(getClientIp(xffReq)).toBe("198.51.100.42");
  });

  it("allows requests up to the limit, blocks excess with 429, and resets after window", () => {
    const baseTime = 1_700_000_000_000;
    const first = checkRateLimit("test:1.2.3.4", 2, 60_000, baseTime);
    const second = checkRateLimit("test:1.2.3.4", 2, 60_000, baseTime + 1000);
    const blocked = checkRateLimit("test:1.2.3.4", 2, 60_000, baseTime + 2000);

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(58);

    const afterWindow = checkRateLimit("test:1.2.3.4", 2, 60_000, baseTime + 60_001);
    expect(afterWindow.allowed).toBe(true);
    expect(afterWindow.remaining).toBe(1);
  });

  it("returns a 429 NextResponse with Retry-After and X-RateLimit headers when exceeded", async () => {
    const makeReq = () =>
      new Request("https://tech.tripistry.in/api/contact", {
        method: "POST",
        headers: { "x-real-ip": "192.0.2.50" },
      });

    for (let i = 0; i < RATE_LIMIT_POLICIES.contactInquiry.limit; i += 1) {
      expect(enforceRateLimit(makeReq(), RATE_LIMIT_POLICIES.contactInquiry)).toBeNull();
    }

    const blockedRes = enforceRateLimit(makeReq(), RATE_LIMIT_POLICIES.contactInquiry);
    expect(blockedRes).not.toBeNull();
    expect(blockedRes?.status).toBe(429);
    expect(blockedRes?.headers.get("Retry-After")).toBeTruthy();
    expect(blockedRes?.headers.get("X-RateLimit-Remaining")).toBe("0");

    const body = (await blockedRes?.json()) as { error?: string };
    expect(body.error).toContain("Too many");
  });
});

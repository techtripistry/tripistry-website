import crypto from "node:crypto";
import type { PoolClient } from "pg";
import { ensureHostSchema } from "@/lib/host-db";
import { cookieOptions, sealToken, unsealToken } from "@/lib/otp";

export const AFFILIATE_COOKIE_NAME = "tripistry_aff_attr";
const MAX_COOKIE_ITEMS = 15;
const CODE_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 unambiguous uppercase alphanumeric chars

export type ReferralSource = "earner_affiliate_link" | "host_property_referral";
export type AttributionModel = "last_click";

export interface PropertyAttributionEntry {
  source: ReferralSource;
  clickId?: string;
  linkId?: string;
  linkCode?: string;
  earnerUserId?: string;
  earnerReferralCode?: string;
  hostReferralCode?: string;
  channel?: string;
  clickedAt: number;
  exp: number;
}

export interface AffiliateCookieMap {
  v: 1;
  items: Record<string, PropertyAttributionEntry>;
}

export interface ReferralSettings {
  cookieDurationDays: number;
  attributionModel: AttributionModel;
  validationPeriodDays: number;
  allowSelfReferral: boolean;
  earnerAutoApprove: boolean;
  minPayoutAmount: number;
  updatedByEmail: string | null;
  updatedAt: string;
}

export function generateAlphaNumericToken(length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += CODE_CHARSET[crypto.randomInt(0, CODE_CHARSET.length)];
  }
  return out;
}

export function generateHostReferralCode(): string {
  return `TRP-${generateAlphaNumericToken(5)}`;
}

export function generateEarnerReferralCode(): string {
  return `ERN-${generateAlphaNumericToken(5)}`;
}

export function generateAffiliateLinkCode(): string {
  return generateAlphaNumericToken(8).toLowerCase();
}

export function generatePayoutRequestCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `PAY-${y}${m}${d}-${generateAlphaNumericToken(4)}`;
}

export async function generateUniqueHostReferralCode(
  client: PoolClient
): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = generateHostReferralCode();
    const res = await client.query(
      "SELECT 1 FROM host_profiles WHERE referral_code = $1 LIMIT 1",
      [code]
    );
    if (res.rowCount === 0) return code;
  }
  throw new Error("Unable to generate a unique host referral code.");
}

export async function generateUniqueEarnerReferralCode(
  client: PoolClient
): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = generateEarnerReferralCode();
    const res = await client.query(
      "SELECT 1 FROM earner_profiles WHERE referral_code = $1 LIMIT 1",
      [code]
    );
    if (res.rowCount === 0) return code;
  }
  throw new Error("Unable to generate a unique earner referral code.");
}

export async function generateUniqueAffiliateLinkCode(
  client: PoolClient
): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = generateAffiliateLinkCode();
    const res = await client.query(
      "SELECT 1 FROM affiliate_links WHERE link_code = $1 LIMIT 1",
      [code]
    );
    if (res.rowCount === 0) return code;
  }
  throw new Error("Unable to generate a unique affiliate link code.");
}

export async function getReferralSettings(): Promise<ReferralSettings> {
  const pool = await ensureHostSchema();
  const res = await pool.query<{
    cookie_duration_days: number;
    attribution_model: AttributionModel;
    validation_period_days: number;
    allow_self_referral: boolean;
    earner_auto_approve: boolean;
    min_payout_amount: number;
    updated_by_email: string | null;
    updated_at: Date;
  }>(
    `SELECT cookie_duration_days, attribution_model, validation_period_days,
            allow_self_referral, earner_auto_approve, min_payout_amount,
            updated_by_email, updated_at
     FROM referral_settings
     WHERE id = 1
     LIMIT 1`
  );
  const r = res.rows[0];
  if (!r) {
    return {
      cookieDurationDays: 30,
      attributionModel: "last_click",
      validationPeriodDays: 7,
      allowSelfReferral: false,
      earnerAutoApprove: false,
      minPayoutAmount: 500,
      updatedByEmail: null,
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    cookieDurationDays: Number(r.cookie_duration_days) || 30,
    attributionModel: "last_click",
    validationPeriodDays: Math.max(0, Number(r.validation_period_days) || 0),
    allowSelfReferral: Boolean(r.allow_self_referral),
    earnerAutoApprove: Boolean(r.earner_auto_approve),
    minPayoutAmount: Math.max(0, Number(r.min_payout_amount) || 0),
    updatedByEmail: r.updated_by_email,
    updatedAt: r.updated_at.toISOString(),
  };
}

export function normalizeChannel(raw?: string | null, referer?: string | null): string {
  const cleaned = (raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 32);
  if (cleaned) return cleaned;

  if (referer) {
    try {
      const host = new URL(referer).hostname.replace(/^www\./, "").toLowerCase();
      if (host.includes("whatsapp") || host.includes("wa.me")) return "whatsapp";
      if (host.includes("instagram")) return "instagram";
      if (host.includes("facebook") || host.includes("fb.com")) return "facebook";
      if (host.includes("youtube") || host.includes("youtu.be")) return "youtube";
      if (host.includes("twitter") || host === "x.com" || host === "t.co") return "x";
      if (host.includes("telegram") || host.includes("t.me")) return "telegram";
      if (host.includes("linkedin") || host === "lnkd.in") return "linkedin";
      if (host.includes("threads.net")) return "threads";
      if (host.includes("pinterest") || host === "pin.it") return "pinterest";
      if (host.includes("reddit") || host === "redd.it") return "reddit";
      if (host.includes("snapchat")) return "snapchat";
      return host.slice(0, 32) || "direct";
    } catch {
      return "direct";
    }
  }
  return "direct";
}

export function isBotUserAgent(ua?: string | null): boolean {
  if (!ua) return false;
  return /bot|crawler|spider|slurp|facebookexternalhit|whatsapp|telegrambot|preview|curl|wget|headless|lighthouse/i.test(
    ua
  );
}

export function hashVisitorIdentity(ip: string, userAgent: string, date = new Date()): string {
  const day = date.toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`tripistry-click:${day}:${ip}:${userAgent.slice(0, 160)}`)
    .digest("hex")
    .slice(0, 32);
}

export function parseAffiliateCookie(rawValue?: string | null): AffiliateCookieMap {
  if (!rawValue) return { v: 1, items: {} };
  const parsed = unsealToken<AffiliateCookieMap>(rawValue);
  if (!parsed || parsed.v !== 1 || !parsed.items || typeof parsed.items !== "object") {
    return { v: 1, items: {} };
  }
  const now = Date.now();
  const pruned: Record<string, PropertyAttributionEntry> = {};
  for (const [slug, entry] of Object.entries(parsed.items)) {
    if (entry && typeof entry.exp === "number" && entry.exp > now) {
      pruned[slug] = entry;
    }
  }
  return { v: 1, items: pruned };
}

/**
 * Updates the per-property attribution cookie map cleanly using Last-Click Wins
 * (most recent click gets credit) while keeping the cookie compact (max 15 properties).
 */
export function applyPropertyAttribution(params: {
  existing: AffiliateCookieMap;
  slug: string;
  entry: Omit<PropertyAttributionEntry, "clickedAt" | "exp">;
  cookieDurationDays: number;
  now?: number;
}): AffiliateCookieMap {
  const now = params.now ?? Date.now();
  const items: Record<string, PropertyAttributionEntry> = {};

  for (const [k, v] of Object.entries(params.existing.items)) {
    if (v && v.exp > now) {
      items[k] = v;
    }
  }

  const exp = now + Math.max(1, params.cookieDurationDays) * 24 * 60 * 60 * 1000;
  items[params.slug] = {
    ...params.entry,
    clickedAt: now,
    exp,
  };

  // Enforce max items keeping most recently clicked entries
  const entries = Object.entries(items)
    .sort((a, b) => b[1].clickedAt - a[1].clickedAt)
    .slice(0, MAX_COOKIE_ITEMS);

  const bounded: Record<string, PropertyAttributionEntry> = {};
  for (const [slug, val] of entries) {
    bounded[slug] = val;
  }

  return { v: 1, items: bounded };
}

export function serializeAffiliateCookie(map: AffiliateCookieMap): string {
  return sealToken<AffiliateCookieMap>(map);
}

export function getAffiliateCookieOptions(cookieDurationDays: number) {
  return cookieOptions(Math.max(1, cookieDurationDays) * 24 * 60 * 60);
}

export function buildCanonicalListingPath(
  kind: "stay" | "experience" | "rental" | "store",
  slug: string
): string {
  if (kind === "stay") return `/stays/${slug}`;
  if (kind === "experience") return `/experiences/${slug}`;
  if (kind === "rental") return `/rentals/${slug}`;
  return `/store/${slug}`;
}

export function buildShortReferralUrl(linkCode: string, channel?: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const query = channel ? `?src=${encodeURIComponent(channel)}` : "";
  return `${base}/r/${encodeURIComponent(linkCode)}${query}`;
}

export function buildHostPropertyReferralUrl(
  hostReferralCode: string,
  slug: string,
  channel?: string
): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const params = new URLSearchParams({ listing: slug });
  if (channel) params.set("src", channel);
  return `${base}/r/${encodeURIComponent(hostReferralCode)}?${params.toString()}`;
}

export interface ManualPayoutTaxBreakdown {
  grossAmount: number;
  otherDeductions: number;
  netPayableAmount: number;
  gstApplicable: boolean;
  gstPercent: number;
  gstAmount: number;
}

/**
 * Computes manual payout amounts with optional deductions and GST metadata.
 */
export function calculateManualPayoutBreakdown(params: {
  grossAmount: number;
  otherDeductions?: number;
  gstApplicable?: boolean;
  gstPercent?: number;
}): ManualPayoutTaxBreakdown {
  const grossAmount = Math.max(0, Math.round(params.grossAmount));
  const otherDeductions = Math.max(0, Math.round(params.otherDeductions || 0));
  const netPayableAmount = Math.max(0, grossAmount - otherDeductions);

  const gstApplicable = Boolean(params.gstApplicable);
  const gstPercent = gstApplicable
    ? Math.min(100, Math.max(0, Number(params.gstPercent) || 0))
    : 0;
  const gstAmount = gstApplicable ? Math.round((grossAmount * gstPercent) / 100) : 0;

  return {
    grossAmount,
    otherDeductions,
    netPayableAmount,
    gstApplicable,
    gstPercent,
    gstAmount,
  };
}

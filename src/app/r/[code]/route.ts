import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ensureHostSchema } from "@/lib/host-db";
import { enforceRateLimit, getClientIp, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";
import {
  AFFILIATE_COOKIE_NAME,
  applyPropertyAttribution,
  buildCanonicalListingPath,
  getAffiliateCookieOptions,
  getReferralSettings,
  hashVisitorIdentity,
  isBotUserAgent,
  normalizeChannel,
  parseAffiliateCookie,
  serializeAffiliateCookie,
} from "@/lib/referrals";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.clickTracking);
  if (limited) return limited;

  const { code } = await context.params;
  const rawCode = decodeURIComponent(code || "").trim();
  const url = new URL(request.url);
  const baseUrl = url.origin;
  const listingParam = url.searchParams.get("listing")?.trim() || "";
  const srcParam = url.searchParams.get("src") || url.searchParams.get("utm_source");
  const referer = request.headers.get("referer");
  const userAgent = request.headers.get("user-agent") || "";
  const ip = getClientIp(request);
  const isBot = isBotUserAgent(userAgent);
  const channel = normalizeChannel(srcParam, referer);

  if (!rawCode) {
    return NextResponse.redirect(new URL("/", baseUrl), 302);
  }

  const pool = await ensureHostSchema();
  const settings = await getReferralSettings();
  const cookieStore = await cookies();
  const existingMap = parseAffiliateCookie(
    cookieStore.get(AFFILIATE_COOKIE_NAME)?.value
  );

  // 1. Check Earner Affiliate Link code (exact case-insensitive match)
  const linkRes = await pool.query<{
    id: string;
    link_code: string;
    earner_user_id: string;
    host_user_id: string | null;
    host_referral_code: string | null;
    listing_type: "stay" | "experience" | "rental" | "store";
    listing_slug: string;
    target_path: string;
    default_source: string | null;
    is_active: boolean;
    earner_status: string;
    account_status: string;
    listing_affiliate_enabled: boolean | null;
  }>(
    `SELECT al.id, al.link_code, al.earner_user_id, al.host_user_id, al.host_referral_code,
            al.listing_type, al.listing_slug, al.target_path, al.default_source, al.is_active,
            ep.status AS earner_status, u.account_status,
            hl.affiliate_enabled AS listing_affiliate_enabled
     FROM affiliate_links al
     JOIN earner_profiles ep ON ep.user_id = al.earner_user_id
     JOIN app_users u ON u.id = al.earner_user_id
     LEFT JOIN host_listings hl ON hl.id = al.listing_id
     WHERE LOWER(al.link_code) = LOWER($1)
     LIMIT 1`,
    [rawCode]
  );

  const link = linkRes.rows[0];
  if (link) {
    const destPath =
      link.target_path || buildCanonicalListingPath(link.listing_type, link.listing_slug);
    const redirectRes = NextResponse.redirect(new URL(destPath, baseUrl), 302);

    const eligible =
      link.is_active &&
      link.earner_status === "approved" &&
      link.account_status !== "suspended" &&
      link.listing_affiliate_enabled !== false;

    if (eligible && !isBot) {
      const effectiveChannel = srcParam
        ? channel
        : referer && channel !== "direct"
          ? channel
          : link.default_source || "direct";
      const visitorHash = hashVisitorIdentity(ip, userAgent);
      let trackedClickId: string | undefined;

      const recentDup = await pool.query<{ id: string }>(
        `SELECT id FROM affiliate_clicks
         WHERE affiliate_link_id = $1
           AND visitor_hash = $2
           AND created_at >= NOW() - INTERVAL '10 minutes'
         ORDER BY created_at DESC
         LIMIT 1`,
        [link.id, visitorHash]
      );

      if ((recentDup.rowCount ?? 0) === 0) {
        const newClickId = crypto.randomUUID();
        trackedClickId = newClickId;
        await pool.query(
          `INSERT INTO affiliate_clicks (
            id, affiliate_link_id, referral_source, channel,
            earner_user_id, host_user_id, host_referral_code,
            listing_slug, visitor_hash, referer, user_agent
          ) VALUES ($1, $2, 'earner_affiliate_link', $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            newClickId,
            link.id,
            effectiveChannel,
            link.earner_user_id,
            link.host_user_id,
            link.host_referral_code,
            link.listing_slug,
            visitorHash,
            referer?.slice(0, 500) || null,
            userAgent.slice(0, 300) || null,
          ]
        );
        await pool.query(
          `UPDATE affiliate_links
           SET clicks_count = clicks_count + 1, updated_at = NOW()
           WHERE id = $1`,
          [link.id]
        );
      } else {
        trackedClickId = recentDup.rows[0]?.id;
      }

      const updatedMap = applyPropertyAttribution({
        existing: existingMap,
        slug: link.listing_slug,
        entry: {
          source: "earner_affiliate_link",
          clickId: trackedClickId,
          linkId: link.id,
          linkCode: link.link_code,
          earnerUserId: link.earner_user_id,
          hostReferralCode: link.host_referral_code || undefined,
          channel: effectiveChannel,
        },
        cookieDurationDays: settings.cookieDurationDays,
      });

      redirectRes.cookies.set(
        AFFILIATE_COOKIE_NAME,
        serializeAffiliateCookie(updatedMap),
        getAffiliateCookieOptions(settings.cookieDurationDays)
      );
    }

    return redirectRes;
  }

  // 2. Fallback: Host Property Referral code (TRP-XXXXX) with optional ?listing=<slug>
  if (/^TRP-[A-Z0-9]{4,8}$/i.test(rawCode)) {
    const hostRes = await pool.query<{
      user_id: string;
      referral_code: string;
      status: string;
    }>(
      `SELECT hp.user_id, hp.referral_code, hp.status
       FROM host_profiles hp
       JOIN app_users u ON u.id = hp.user_id
       WHERE UPPER(hp.referral_code) = UPPER($1)
         AND hp.status = 'approved'
         AND u.account_status != 'suspended'
       LIMIT 1`,
      [rawCode]
    );

    const host = hostRes.rows[0];
    if (host) {
      let destPath = `/hosts/${host.user_id}`;
      let targetSlug = listingParam;

      if (listingParam) {
        const lRes = await pool.query<{
          slug: string;
          listing_type: "stay" | "experience" | "rental";
        }>(
          `SELECT slug, listing_type FROM host_listings
           WHERE slug = $1 AND status = 'approved'
           LIMIT 1`,
          [listingParam]
        );
        if (lRes.rows[0]) {
          targetSlug = lRes.rows[0].slug;
          destPath = buildCanonicalListingPath(lRes.rows[0].listing_type, lRes.rows[0].slug);
        }
      }

      const redirectRes = NextResponse.redirect(new URL(destPath, baseUrl), 302);
      if (targetSlug && !isBot) {
        const visitorHash = hashVisitorIdentity(ip, userAgent);
        await pool.query(
          `INSERT INTO affiliate_clicks (
            id, affiliate_link_id, referral_source, channel,
            earner_user_id, host_user_id, host_referral_code,
            listing_slug, visitor_hash, referer, user_agent
          ) VALUES ($1, NULL, 'host_property_referral', $2, NULL, $3, $4, $5, $6, $7, $8)`,
          [
            crypto.randomUUID(),
            channel,
            host.user_id,
            host.referral_code,
            targetSlug,
            visitorHash,
            referer?.slice(0, 500) || null,
            userAgent.slice(0, 300) || null,
          ]
        );

        const updatedMap = applyPropertyAttribution({
          existing: existingMap,
          slug: targetSlug,
          entry: {
            source: "host_property_referral",
            hostReferralCode: host.referral_code,
            channel,
          },
          cookieDurationDays: settings.cookieDurationDays,
        });

        redirectRes.cookies.set(
          AFFILIATE_COOKIE_NAME,
          serializeAffiliateCookie(updatedMap),
          getAffiliateCookieOptions(settings.cookieDurationDays)
        );
      }

      return redirectRes;
    }
  }

  return NextResponse.redirect(new URL("/", baseUrl), 302);
}

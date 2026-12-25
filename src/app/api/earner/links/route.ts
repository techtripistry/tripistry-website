import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getExperienceBySlug,
  getProductBySlug,
  getRentalBySlug,
  getStayBySlug,
} from "@/lib/cms";
import {
  listCommissionRules,
  resolveServiceCommissionRule,
  type OwnerType,
} from "@/lib/commissions";
import { requireApprovedEarnerSession, requireEarnerSession } from "@/lib/host-auth";
import { ensureHostSchema, withHostTransaction } from "@/lib/host-db";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";
import {
  buildCanonicalListingPath,
  buildShortReferralUrl,
  generateUniqueAffiliateLinkCode,
} from "@/lib/referrals";

const createLinkSchema = z.object({
  listingType: z.enum(["stay", "experience", "rental", "store"]),
  listingSlug: z.string().trim().min(1),
  defaultSource: z.string().trim().max(32).optional(),
  campaignTag: z.string().trim().max(64).optional(),
});

export async function GET() {
  const session = await requireEarnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pool = await ensureHostSchema();
  const profileRes = await pool.query<{ status: string }>(
    "SELECT status FROM earner_profiles WHERE user_id = $1 LIMIT 1",
    [session.userId]
  );
  const isApproved = profileRes.rows[0]?.status === "approved";

  const res = await pool.query<{
    id: string;
    link_code: string;
    host_referral_code: string | null;
    owner_type: OwnerType;
    listing_type: "stay" | "experience" | "rental" | "store";
    listing_category: string | null;
    listing_title: string;
    listing_slug: string;
    target_path: string;
    default_source: string | null;
    campaign_tag: string | null;
    is_active: boolean;
    clicks_count: number;
    leads_count: number;
    conversions_count: number;
    created_at: Date;
  }>(
    `SELECT id, link_code, host_referral_code, owner_type, listing_type, listing_category,
            listing_title, listing_slug, target_path, default_source, campaign_tag,
            is_active, clicks_count, leads_count, conversions_count, created_at
     FROM affiliate_links
     WHERE earner_user_id = $1
     ORDER BY created_at DESC`,
    [session.userId]
  );

  return NextResponse.json({
    links: res.rows.map((r) => ({
      id: r.id,
      linkCode: isApproved ? r.link_code : "LOCKED",
      shortUrl: isApproved
        ? buildShortReferralUrl(r.link_code, r.default_source || undefined)
        : null,
      hostReferralCode: r.host_referral_code,
      ownerType: r.owner_type,
      listingType: r.listing_type,
      listingCategory: r.listing_category,
      listingTitle: r.listing_title,
      listingSlug: r.listing_slug,
      targetPath: r.target_path,
      defaultSource: r.default_source,
      campaignTag: r.campaign_tag,
      isActive: r.is_active && isApproved,
      clicksCount: r.clicks_count,
      leadsCount: r.leads_count,
      conversionsCount: r.conversions_count,
      createdAt: r.created_at.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.authRegister);
  if (limited) return limited;

  const auth = await requireApprovedEarnerSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid link payload." },
      { status: 400 }
    );
  }

  const { listingType, listingSlug, defaultSource, campaignTag } = parsed.data;
  const pool = await ensureHostSchema();

  // Check if link already exists for this earner+listing
  const existing = await pool.query<{ id: string; link_code: string }>(
    `SELECT id, link_code FROM affiliate_links
     WHERE earner_user_id = $1 AND listing_slug = $2
     LIMIT 1`,
    [auth.session.userId, listingSlug]
  );
  if (existing.rows[0]) {
    return NextResponse.json({
      ok: true,
      reused: true,
      link: {
        id: existing.rows[0].id,
        linkCode: existing.rows[0].link_code,
        shortUrl: buildShortReferralUrl(existing.rows[0].link_code, defaultSource),
      },
    });
  }

  // Resolve listing metadata (host_listings first, then CMS catalog)
  let listingId: string | null = null;
  let hostUserId: string | null = null;
  let hostProfileId: string | null = null;
  let hostReferralCode: string | null = null;
  let ownerType: OwnerType = "internal";
  let listingTitle = "";
  let listingCategory: string | null = null;
  let listingAffiliateEnabled = true;

  const hlRes = await pool.query<{
    id: string;
    host_user_id: string;
    host_profile_id: string | null;
    owner_type: OwnerType;
    title: string;
    category: string;
    affiliate_enabled: boolean;
    host_referral_code: string | null;
  }>(
    `SELECT hl.id, hl.host_user_id, hl.host_profile_id, hl.owner_type,
            hl.title, hl.category, hl.affiliate_enabled, hp.referral_code AS host_referral_code
     FROM host_listings hl
     LEFT JOIN host_profiles hp ON hp.id = hl.host_profile_id
     WHERE hl.slug = $1 AND hl.status = 'approved'
     LIMIT 1`,
    [listingSlug]
  );
  if (hlRes.rows[0]) {
    const hl = hlRes.rows[0];
    listingId = hl.id;
    hostUserId = hl.host_user_id;
    hostProfileId = hl.host_profile_id;
    hostReferralCode = hl.host_referral_code;
    ownerType = hl.owner_type === "internal" ? "internal" : "external";
    listingTitle = hl.title;
    listingCategory = hl.category;
    listingAffiliateEnabled = hl.affiliate_enabled !== false;
  } else {
    if (listingType === "stay") {
      const s = await getStayBySlug(listingSlug);
      if (s) {
        listingTitle = s.title;
        listingCategory = s.category;
      }
    } else if (listingType === "experience") {
      const e = await getExperienceBySlug(listingSlug);
      if (e) {
        listingTitle = e.title;
        listingCategory = e.category;
      }
    } else if (listingType === "rental") {
      const r = await getRentalBySlug(listingSlug);
      if (r) {
        listingTitle = r.title;
        listingCategory = r.category;
      }
    } else if (listingType === "store") {
      const p = await getProductBySlug(listingSlug);
      if (p) {
        listingTitle = p.title;
        listingCategory = p.category;
      }
    }
  }

  if (!listingTitle) {
    return NextResponse.json(
      { error: "Listing not found or not approved for sharing." },
      { status: 404 }
    );
  }

  const rules = await listCommissionRules("earner_affiliate");
  const rule = resolveServiceCommissionRule(rules, "earner_affiliate", listingType);

  if (!rule || !rule.isActive) {
    return NextResponse.json(
      { error: "Affiliate sharing is currently paused for this service type." },
      { status: 403 }
    );
  }

  const targetPath = buildCanonicalListingPath(listingType, listingSlug);
  const linkId = crypto.randomUUID();
  let linkCode = "";

  await withHostTransaction(async (client) => {
    linkCode = await generateUniqueAffiliateLinkCode(client);
    await client.query(
      `INSERT INTO affiliate_links (
        id, link_code, earner_user_id, host_user_id, host_profile_id, host_referral_code,
        owner_type, listing_id, listing_type, listing_category, listing_title, listing_slug,
        target_path, default_source, campaign_tag, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, TRUE)`,
      [
        linkId,
        linkCode,
        auth.session.userId,
        hostUserId,
        hostProfileId,
        hostReferralCode,
        ownerType,
        listingId,
        listingType,
        listingCategory,
        listingTitle,
        listingSlug,
        targetPath,
        defaultSource?.toLowerCase() || null,
        campaignTag || null,
      ]
    );
  });

  return NextResponse.json(
    {
      ok: true,
      reused: false,
      link: {
        id: linkId,
        linkCode,
        shortUrl: buildShortReferralUrl(linkCode, defaultSource?.toLowerCase()),
        listingTitle,
        listingSlug,
        targetPath,
      },
    },
    { status: 201 }
  );
}

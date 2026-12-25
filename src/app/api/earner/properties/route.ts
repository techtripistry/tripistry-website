import { NextResponse } from "next/server";
import {
  getPublishedExperiences,
  getPublishedProducts,
  getPublishedRentals,
  getPublishedStays,
} from "@/lib/cms";
import {
  computePercentCommission,
  listCommissionRules,
  resolveServiceCommissionRule,
  type OwnerType,
} from "@/lib/commissions";
import { requireEarnerSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { buildCanonicalListingPath } from "@/lib/referrals";
import type { CartItemKind } from "@/types";

export interface AffiliatePropertyItem {
  id: string;
  slug: string;
  title: string;
  listingType: CartItemKind;
  category: string;
  location: string;
  price: number;
  image: string;
  ownerType: OwnerType;
  hostReferralCode: string | null;
  targetPath: string;
  affiliateEnabled: boolean;
  ruleLabel: string;
  estimatedCommission: number;
  existingLinkCode: string | null;
}

export async function GET(request: Request) {
  const session = await requireEarnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const typeFilter = (searchParams.get("type") || "all").toLowerCase();
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const pool = await ensureHostSchema();
  const [rules, hostListingsRes, existingLinksRes, stays, experiences, rentals, products] =
    await Promise.all([
      listCommissionRules("earner_affiliate"),
      pool.query<{
        id: string;
        slug: string;
        title: string;
        listing_type: "stay" | "experience" | "rental";
        category: string;
        location: string;
        price: number;
        images: string[];
        owner_type: OwnerType;
        affiliate_enabled: boolean;
        host_referral_code: string | null;
      }>(
        `SELECT hl.id, hl.slug, hl.title, hl.listing_type, hl.category, hl.location,
                hl.price, hl.images, hl.owner_type, hl.affiliate_enabled,
                hp.referral_code AS host_referral_code
         FROM host_listings hl
         LEFT JOIN host_profiles hp ON hp.id = hl.host_profile_id
         WHERE hl.status = 'approved'`
      ),
      pool.query<{ listing_slug: string; link_code: string }>(
        "SELECT listing_slug, link_code FROM affiliate_links WHERE earner_user_id = $1",
        [session.userId]
      ),
      getPublishedStays().catch(() => []),
      getPublishedExperiences().catch(() => []),
      getPublishedRentals().catch(() => []),
      getPublishedProducts().catch(() => []),
    ]);

  const linkMap = new Map<string, string>();
  for (const l of existingLinksRes.rows) {
    linkMap.set(l.listing_slug, l.link_code);
  }

  const seenSlugs = new Set<string>();
  const items: AffiliatePropertyItem[] = [];

  const pushItem = (params: {
    id: string;
    slug: string;
    title: string;
    listingType: CartItemKind;
    category: string;
    location: string;
    price: number;
    image: string;
    ownerType: OwnerType;
    hostReferralCode: string | null;
    listingAffiliateEnabled: boolean;
  }) => {
    if (seenSlugs.has(params.slug)) return;
    seenSlugs.add(params.slug);

    const rule = resolveServiceCommissionRule(
      rules,
      "earner_affiliate",
      params.listingType
    );
    const enabled = Boolean(rule && rule.isActive);

    items.push({
      id: params.id,
      slug: params.slug,
      title: params.title,
      listingType: params.listingType,
      category: params.category,
      location: params.location,
      price: params.price,
      image: params.image,
      ownerType: params.ownerType,
      hostReferralCode: params.hostReferralCode,
      targetPath: buildCanonicalListingPath(params.listingType, params.slug),
      affiliateEnabled: enabled,
      ruleLabel: rule && enabled ? `${rule.commissionPercent}%` : "Inactive",
      estimatedCommission:
        rule && enabled
          ? computePercentCommission(params.price, rule.commissionPercent)
          : 0,
      existingLinkCode: linkMap.get(params.slug) ?? null,
    });
  };

  for (const hl of hostListingsRes.rows) {
    pushItem({
      id: hl.id,
      slug: hl.slug,
      title: hl.title,
      listingType: hl.listing_type,
      category: hl.category,
      location: hl.location,
      price: Number(hl.price) || 0,
      image: Array.isArray(hl.images) && hl.images[0] ? hl.images[0] : "/images/hero-goa.jpg",
      ownerType: hl.owner_type === "internal" ? "internal" : "external",
      hostReferralCode: hl.host_referral_code,
      listingAffiliateEnabled: hl.affiliate_enabled !== false,
    });
  }

  for (const s of stays) {
    pushItem({
      id: s.id,
      slug: s.slug,
      title: s.title,
      listingType: "stay",
      category: s.category,
      location: s.location,
      price: s.pricePerNight,
      image: s.image,
      ownerType: "internal",
      hostReferralCode: null,
      listingAffiliateEnabled: true,
    });
  }
  for (const e of experiences) {
    pushItem({
      id: e.id,
      slug: e.slug,
      title: e.title,
      listingType: "experience",
      category: e.category,
      location: e.location,
      price: e.pricePerPerson,
      image: e.image,
      ownerType: "internal",
      hostReferralCode: null,
      listingAffiliateEnabled: true,
    });
  }
  for (const r of rentals) {
    pushItem({
      id: r.id,
      slug: r.slug,
      title: r.title,
      listingType: "rental",
      category: r.category,
      location: r.location,
      price: r.price,
      image: r.image,
      ownerType: "internal",
      hostReferralCode: null,
      listingAffiliateEnabled: true,
    });
  }
  for (const p of products) {
    pushItem({
      id: p.id,
      slug: p.slug,
      title: p.title,
      listingType: "store",
      category: p.category,
      location: p.origin,
      price: p.price,
      image: p.image,
      ownerType: "internal",
      hostReferralCode: null,
      listingAffiliateEnabled: true,
    });
  }

  const filtered = items.filter((item) => {
    if (typeFilter !== "all" && item.listingType !== typeFilter) return false;
    if (q) {
      const hay = `${item.title} ${item.category} ${item.location} ${item.ownerType}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json({ properties: filtered });
}

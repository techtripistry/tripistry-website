import { NextResponse } from "next/server";
import { getRecipientBalanceSummary } from "@/lib/commissions";
import { requireHostSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { buildHostPropertyReferralUrl, getReferralSettings } from "@/lib/referrals";

export async function GET() {
  const session = await requireHostSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pool = await ensureHostSchema();
  const [
    profileRes,
    listingsRes,
    affiliateStatsRes,
    recruitmentRes,
    propertyRewardsRes,
    balances,
    settings,
  ] = await Promise.all([
    pool.query<{ referral_code: string | null; referred_by_host_code: string | null }>(
      "SELECT referral_code, referred_by_host_code FROM host_profiles WHERE user_id = $1 LIMIT 1",
      [session.userId]
    ),
    pool.query<{
      id: string;
      title: string;
      slug: string;
      listing_type: "stay" | "experience" | "rental";
      status: string;
      affiliate_enabled: boolean;
    }>(
      `SELECT id, title, slug, listing_type, status, affiliate_enabled
       FROM host_listings
       WHERE host_user_id = $1
       ORDER BY created_at DESC`,
      [session.userId]
    ),
    pool.query<{
      clicks_count: string;
      leads_count: string;
      conversions_count: string;
      earner_links_count: string;
    }>(
      `SELECT COUNT(*)::text AS earner_links_count,
              COALESCE(SUM(clicks_count), 0)::text AS clicks_count,
              COALESCE(SUM(leads_count), 0)::text AS leads_count,
              COALESCE(SUM(conversions_count), 0)::text AS conversions_count
       FROM affiliate_links
       WHERE host_user_id = $1`,
      [session.userId]
    ),
    pool.query<{
      id: string;
      referred_host_name: string;
      referred_host_email: string;
      referred_host_status: string;
      status: string;
      reward_amount: number;
      qualification_note: string | null;
      created_at: Date;
    }>(
      `SELECT hr.id, hp.full_name AS referred_host_name, hp.email AS referred_host_email,
              hp.status AS referred_host_status, hr.status, hr.reward_amount,
              hr.qualification_note, hr.created_at
       FROM host_recruitment_referrals hr
       JOIN host_profiles hp ON hp.user_id = hr.referred_host_user_id
       WHERE hr.referrer_host_user_id = $1
       ORDER BY hr.created_at DESC`,
      [session.userId]
    ),
    pool.query<{
      id: string;
      commission_type: string;
      commission_source: string;
      source_channel: string | null;
      booking_reference: string | null;
      listing_title: string | null;
      gross_item_amount: number;
      commission_amount: number;
      net_payout_amount: number;
      status: string;
      created_at: Date;
    }>(
      `SELECT id, commission_type, commission_source, source_channel,
              booking_reference, listing_title, gross_item_amount,
              commission_amount, net_payout_amount, status, created_at
       FROM commission_ledger
       WHERE recipient_role = 'HOST' AND recipient_user_id = $1
       ORDER BY created_at DESC
       LIMIT 100`,
      [session.userId]
    ),
    getRecipientBalanceSummary(pool, "HOST", session.userId),
    getReferralSettings(),
  ]);

  const referralCode = profileRes.rows[0]?.referral_code || "";
  const stats = affiliateStatsRes.rows[0];

  return NextResponse.json({
    referralCode,
    referredByHostCode: profileRes.rows[0]?.referred_by_host_code || null,
    propertyLinks: listingsRes.rows.map((l) => ({
      id: l.id,
      title: l.title,
      slug: l.slug,
      listingType: l.listing_type,
      status: l.status,
      affiliateEnabled: l.affiliate_enabled,
      referralUrl: referralCode
        ? buildHostPropertyReferralUrl(referralCode, l.slug)
        : null,
    })),
    affiliateActivity: {
      earnerLinksCount: Number(stats?.earner_links_count || 0),
      clicksCount: Number(stats?.clicks_count || 0),
      leadsCount: Number(stats?.leads_count || 0),
      conversionsCount: Number(stats?.conversions_count || 0),
    },
    hostRecruitmentReferrals: recruitmentRes.rows.map((r) => ({
      id: r.id,
      referredHostName: r.referred_host_name,
      referredHostEmail: r.referred_host_email,
      referredHostStatus: r.referred_host_status,
      status: r.status,
      rewardAmount: r.reward_amount,
      qualificationNote: r.qualification_note,
      createdAt: r.created_at.toISOString(),
    })),
    ledger: propertyRewardsRes.rows.map((r) => ({
      id: r.id,
      commissionType: r.commission_type,
      commissionSource: r.commission_source,
      sourceChannel: r.source_channel || "direct",
      bookingReference: r.booking_reference,
      listingTitle: r.listing_title,
      grossItemAmount: r.gross_item_amount,
      commissionAmount: r.commission_amount,
      netPayoutAmount: r.net_payout_amount,
      status: r.status,
      createdAt: r.created_at.toISOString(),
    })),
    balances,
    settings: {
      minPayoutAmount: settings.minPayoutAmount,
      validationPeriodDays: settings.validationPeriodDays,
    },
  });
}

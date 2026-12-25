import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { buildShortReferralUrl } from "@/lib/referrals";

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }

  const pool = await ensureHostSchema();
  const [hostCodesRes, affiliateLinksRes, recruitmentsRes, channelStatsRes] =
    await Promise.all([
      pool.query<{
        id: string;
        user_id: string;
        full_name: string;
        email: string;
        referral_code: string | null;
        referred_by_host_code: string | null;
        status: string;
        listings_count: string;
      }>(
        `SELECT hp.id, hp.user_id, hp.full_name, hp.email, hp.referral_code,
                hp.referred_by_host_code, hp.status,
                COUNT(hl.id)::text AS listings_count
         FROM host_profiles hp
         LEFT JOIN host_listings hl ON hl.host_user_id = hp.user_id
         GROUP BY hp.id
         ORDER BY hp.created_at DESC`
      ),
      pool.query<{
        id: string;
        link_code: string;
        earner_name: string;
        earner_code: string;
        host_referral_code: string | null;
        listing_title: string;
        listing_slug: string;
        listing_type: string;
        owner_type: string;
        default_source: string | null;
        is_active: boolean;
        clicks_count: number;
        leads_count: number;
        conversions_count: number;
        created_at: Date;
      }>(
        `SELECT al.id, al.link_code, ep.full_name AS earner_name,
                ep.referral_code AS earner_code, al.host_referral_code,
                al.listing_title, al.listing_slug, al.listing_type, al.owner_type,
                al.default_source, al.is_active, al.clicks_count, al.leads_count,
                al.conversions_count, al.created_at
         FROM affiliate_links al
         JOIN earner_profiles ep ON ep.user_id = al.earner_user_id
         ORDER BY al.created_at DESC
         LIMIT 250`
      ),
      pool.query<{
        id: string;
        referrer_code: string;
        referrer_name: string;
        referred_name: string;
        referred_email: string;
        referred_status: string;
        status: string;
        reward_amount: number;
        qualification_note: string | null;
        created_at: Date;
      }>(
        `SELECT hr.id, hr.referrer_code,
                rp.full_name AS referrer_name,
                np.full_name AS referred_name,
                np.email AS referred_email,
                np.status AS referred_status,
                hr.status, hr.reward_amount, hr.qualification_note, hr.created_at
         FROM host_recruitment_referrals hr
         JOIN host_profiles rp ON rp.user_id = hr.referrer_host_user_id
         JOIN host_profiles np ON np.user_id = hr.referred_host_user_id
         ORDER BY hr.created_at DESC`
      ),
      pool.query<{
        referral_source: string;
        channel: string;
        clicks: string;
        conversions: string;
      }>(
        `SELECT referral_source,
                COALESCE(channel, 'direct') AS channel,
                COUNT(*)::text AS clicks,
                COUNT(converted_booking_id)::text AS conversions
         FROM affiliate_clicks
         GROUP BY referral_source, COALESCE(channel, 'direct')
         ORDER BY COUNT(*) DESC
         LIMIT 30`
      ),
    ]);

  return NextResponse.json({
    hostCodes: hostCodesRes.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      fullName: r.full_name,
      email: r.email,
      referralCode: r.referral_code,
      referredByHostCode: r.referred_by_host_code,
      status: r.status,
      listingsCount: Number(r.listings_count),
    })),
    affiliateLinks: affiliateLinksRes.rows.map((r) => ({
      id: r.id,
      linkCode: r.link_code,
      shortUrl: buildShortReferralUrl(r.link_code, r.default_source || undefined),
      earnerName: r.earner_name,
      earnerCode: r.earner_code,
      hostReferralCode: r.host_referral_code,
      listingTitle: r.listing_title,
      listingSlug: r.listing_slug,
      listingType: r.listing_type,
      ownerType: r.owner_type,
      defaultSource: r.default_source,
      isActive: r.is_active,
      clicksCount: r.clicks_count,
      leadsCount: r.leads_count,
      conversionsCount: r.conversions_count,
      createdAt: r.created_at.toISOString(),
    })),
    hostRecruitments: recruitmentsRes.rows.map((r) => ({
      id: r.id,
      referrerCode: r.referrer_code,
      referrerName: r.referrer_name,
      referredName: r.referred_name,
      referredEmail: r.referred_email,
      referredStatus: r.referred_status,
      status: r.status,
      rewardAmount: r.reward_amount,
      qualificationNote: r.qualification_note,
      createdAt: r.created_at.toISOString(),
    })),
    channelBreakdown: channelStatsRes.rows.map((r) => ({
      referralSource: r.referral_source,
      channel: r.channel,
      clicks: Number(r.clicks),
      conversions: Number(r.conversions),
    })),
  });
}

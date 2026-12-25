import { NextResponse } from "next/server";
import { promoteEligibleCommissions } from "@/lib/commissions";
import { requireEarnerSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

export async function GET() {
  const session = await requireEarnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pool = await ensureHostSchema();
  await promoteEligibleCommissions(pool);

  const [totalsRes, channelsRes, ledgerRes] = await Promise.all([
    pool.query<{
      clicks_count: string;
      leads_count: string;
      conversions_count: string;
      links_count: string;
    }>(
      `SELECT COUNT(*)::text AS links_count,
              COALESCE(SUM(clicks_count), 0)::text AS clicks_count,
              COALESCE(SUM(leads_count), 0)::text AS leads_count,
              COALESCE(SUM(conversions_count), 0)::text AS conversions_count
       FROM affiliate_links
       WHERE earner_user_id = $1`,
      [session.userId]
    ),
    pool.query<{ channel: string; clicks: string; conversions: string }>(
      `SELECT COALESCE(channel, 'direct') AS channel,
              COUNT(*)::text AS clicks,
              COUNT(converted_booking_id)::text AS conversions
       FROM affiliate_clicks
       WHERE earner_user_id = $1
       GROUP BY COALESCE(channel, 'direct')
       ORDER BY COUNT(*) DESC`,
      [session.userId]
    ),
    pool.query<{ source_channel: string; bookings: string; earnings: string }>(
      `SELECT COALESCE(source_channel, 'direct') AS source_channel,
              COUNT(*)::text AS bookings,
              COALESCE(SUM(commission_amount), 0)::text AS earnings
       FROM commission_ledger
       WHERE recipient_role = 'EARNER'
         AND recipient_user_id = $1
         AND status NOT IN ('voided', 'reversed', 'rejected')
       GROUP BY COALESCE(source_channel, 'direct')
       ORDER BY COALESCE(SUM(commission_amount), 0) DESC`,
      [session.userId]
    ),
  ]);

  const t = totalsRes.rows[0];
  const clicks = Number(t?.clicks_count || 0);
  const conversions = Number(t?.conversions_count || 0);

  return NextResponse.json({
    totals: {
      linksCount: Number(t?.links_count || 0),
      clicksCount: clicks,
      leadsCount: Number(t?.leads_count || 0),
      conversionsCount: conversions,
      conversionRate: clicks > 0 ? Number(((conversions / clicks) * 100).toFixed(2)) : 0,
    },
    channels: channelsRes.rows.map((r) => ({
      channel: r.channel,
      clicks: Number(r.clicks),
      conversions: Number(r.conversions),
    })),
    earningsByChannel: ledgerRes.rows.map((r) => ({
      channel: r.source_channel,
      bookings: Number(r.bookings),
      earnings: Number(r.earnings),
    })),
  });
}

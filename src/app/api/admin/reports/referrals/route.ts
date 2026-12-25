import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

function getRangeStart(range: string): string | null {
  const now = new Date();
  if (range === "today") {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  }
  if (range === "week") {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).toISOString();
  }
  if (range === "month") {
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  }
  return null;
}

function csvCell(val: unknown): string {
  const s = String(val ?? "");
  return `"${s.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const range = (searchParams.get("range") || "all_time").toLowerCase();
  const format = (searchParams.get("format") || "json").toLowerCase();
  const startIso = getRangeStart(range);

  const pool = await ensureHostSchema();
  const [earnerReportRes, hostReportRes] = await Promise.all([
    pool.query<{
      full_name: string;
      email: string;
      referral_code: string;
      status: string;
      links_count: string;
      clicks_count: string;
      leads_count: string;
      conversions_count: string;
      pending_amt: string;
      eligible_amt: string;
      approved_amt: string;
      paid_amt: string;
    }>(
      `SELECT ep.full_name, ep.email, ep.referral_code, ep.status,
              COALESCE(al.links_count, 0)::text AS links_count,
              COALESCE(al.clicks_count, 0)::text AS clicks_count,
              COALESCE(al.leads_count, 0)::text AS leads_count,
              COALESCE(al.conversions_count, 0)::text AS conversions_count,
              COALESCE(cl.pending_amt, 0)::text AS pending_amt,
              COALESCE(cl.eligible_amt, 0)::text AS eligible_amt,
              COALESCE(cl.approved_amt, 0)::text AS approved_amt,
              COALESCE(cl.paid_amt, 0)::text AS paid_amt
       FROM earner_profiles ep
       LEFT JOIN (
         SELECT earner_user_id, COUNT(*) AS links_count,
                SUM(clicks_count) AS clicks_count,
                SUM(leads_count) AS leads_count,
                SUM(conversions_count) AS conversions_count
         FROM affiliate_links
         GROUP BY earner_user_id
       ) al ON al.earner_user_id = ep.user_id
       LEFT JOIN (
         SELECT recipient_user_id,
                SUM(CASE WHEN status = 'pending' THEN net_payout_amount ELSE 0 END) AS pending_amt,
                SUM(CASE WHEN status = 'eligible' THEN net_payout_amount ELSE 0 END) AS eligible_amt,
                SUM(CASE WHEN status = 'approved' THEN net_payout_amount ELSE 0 END) AS approved_amt,
                SUM(CASE WHEN status = 'paid' THEN net_payout_amount ELSE 0 END) AS paid_amt
         FROM commission_ledger
         WHERE recipient_role = 'EARNER'
           AND ($1::timestamptz IS NULL OR created_at >= $1::timestamptz)
         GROUP BY recipient_user_id
       ) cl ON cl.recipient_user_id = ep.user_id
       ORDER BY COALESCE(cl.paid_amt, 0) + COALESCE(cl.eligible_amt, 0) + COALESCE(cl.pending_amt, 0) DESC`,
      [startIso]
    ),
    pool.query<{
      full_name: string;
      email: string;
      referral_code: string | null;
      status: string;
      recruited_hosts_count: string;
      property_referral_amt: string;
      recruitment_bonus_amt: string;
      platform_fee_net_amt: string;
      paid_amt: string;
    }>(
      `SELECT hp.full_name, hp.email, hp.referral_code, hp.status,
              COALESCE(hr.recruited_count, 0)::text AS recruited_hosts_count,
              COALESCE(cl.prop_ref_amt, 0)::text AS property_referral_amt,
              COALESCE(cl.recruit_amt, 0)::text AS recruitment_bonus_amt,
              COALESCE(cl.host_net_amt, 0)::text AS platform_fee_net_amt,
              COALESCE(cl.paid_amt, 0)::text AS paid_amt
       FROM host_profiles hp
       LEFT JOIN (
         SELECT referrer_host_user_id, COUNT(*) AS recruited_count
         FROM host_recruitment_referrals
         GROUP BY referrer_host_user_id
       ) hr ON hr.referrer_host_user_id = hp.user_id
       LEFT JOIN (
         SELECT recipient_user_id,
                SUM(CASE WHEN commission_type = 'host_property_referral' AND status NOT IN ('voided', 'reversed', 'rejected') THEN net_payout_amount ELSE 0 END) AS prop_ref_amt,
                SUM(CASE WHEN commission_type = 'host_recruitment' AND status NOT IN ('voided', 'reversed', 'rejected') THEN net_payout_amount ELSE 0 END) AS recruit_amt,
                SUM(CASE WHEN commission_type = 'host_platform_fee' AND status NOT IN ('voided', 'reversed', 'rejected') THEN net_payout_amount ELSE 0 END) AS host_net_amt,
                SUM(CASE WHEN status = 'paid' THEN net_payout_amount ELSE 0 END) AS paid_amt
         FROM commission_ledger
         WHERE recipient_role = 'HOST'
           AND ($1::timestamptz IS NULL OR created_at >= $1::timestamptz)
         GROUP BY recipient_user_id
       ) cl ON cl.recipient_user_id = hp.user_id
       ORDER BY COALESCE(cl.host_net_amt, 0) + COALESCE(cl.prop_ref_amt, 0) + COALESCE(cl.recruit_amt, 0) DESC`,
      [startIso]
    ),
  ]);

  if (format === "csv") {
    const lines = [
      "Type,Name,Email,Code,Status,Metric1,Metric2,PendingOrPropRef,EligibleOrRecruitment,ApprovedOrHostNet,Paid",
      ...earnerReportRes.rows.map((r) =>
        [
          "EARNER",
          r.full_name,
          r.email,
          r.referral_code,
          r.status,
          `Clicks:${r.clicks_count}`,
          `Conversions:${r.conversions_count}`,
          r.pending_amt,
          r.eligible_amt,
          r.approved_amt,
          r.paid_amt,
        ]
          .map(csvCell)
          .join(",")
      ),
      ...hostReportRes.rows.map((r) =>
        [
          "HOST",
          r.full_name,
          r.email,
          r.referral_code || "",
          r.status,
          `RecruitedHosts:${r.recruited_hosts_count}`,
          "",
          r.property_referral_amt,
          r.recruitment_bonus_amt,
          r.platform_fee_net_amt,
          r.paid_amt,
        ]
          .map(csvCell)
          .join(",")
      ),
    ];
    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tripistry-referral-report-${range}.csv"`,
      },
    });
  }

  return NextResponse.json({
    range,
    earners: earnerReportRes.rows.map((r) => ({
      fullName: r.full_name,
      email: r.email,
      referralCode: r.referral_code,
      status: r.status,
      linksCount: Number(r.links_count),
      clicksCount: Number(r.clicks_count),
      leadsCount: Number(r.leads_count),
      conversionsCount: Number(r.conversions_count),
      pendingAmount: Number(r.pending_amt),
      eligibleAmount: Number(r.eligible_amt),
      approvedAmount: Number(r.approved_amt),
      paidAmount: Number(r.paid_amt),
    })),
    hosts: hostReportRes.rows.map((r) => ({
      fullName: r.full_name,
      email: r.email,
      referralCode: r.referral_code,
      status: r.status,
      recruitedHostsCount: Number(r.recruited_hosts_count),
      propertyReferralAmount: Number(r.property_referral_amt),
      recruitmentBonusAmount: Number(r.recruitment_bonus_amt),
      platformFeeNetAmount: Number(r.platform_fee_net_amt),
      paidAmount: Number(r.paid_amt),
    })),
  });
}

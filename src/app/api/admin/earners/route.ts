import { NextResponse } from "next/server";
import { promoteEligibleCommissions } from "@/lib/commissions";
import { requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }

  const pool = await ensureHostSchema();
  await promoteEligibleCommissions(pool);

  const res = await pool.query<{
    id: string;
    user_id: string;
    full_name: string;
    email: string;
    phone: string;
    city: string;
    bio: string;
    social_links: Record<string, string>;
    referral_code: string;
    status: string;
    rejection_reason: string | null;
    account_status: string;
    payout_status: string | null;
    account_number_last4: string | null;
    ifsc_code: string | null;
    pan_masked: string | null;
    gstin: string | null;
    links_count: string;
    clicks_count: string;
    leads_count: string;
    conversions_count: string;
    pending_amount: string;
    eligible_amount: string;
    approved_amount: string;
    paid_amount: string;
    created_at: Date;
  }>(
    `SELECT ep.id, ep.user_id, ep.full_name, ep.email, ep.phone, ep.city, ep.bio,
            ep.social_links, ep.referral_code, ep.status, ep.rejection_reason,
            u.account_status,
            pa.verification_status AS payout_status,
            pa.account_number_last4, pa.ifsc_code, pa.pan_masked, pa.gstin,
            COALESCE(al.links_count, 0)::text AS links_count,
            COALESCE(al.clicks_count, 0)::text AS clicks_count,
            COALESCE(al.leads_count, 0)::text AS leads_count,
            COALESCE(al.conversions_count, 0)::text AS conversions_count,
            COALESCE(cl.pending_amount, 0)::text AS pending_amount,
            COALESCE(cl.eligible_amount, 0)::text AS eligible_amount,
            COALESCE(cl.approved_amount, 0)::text AS approved_amount,
            COALESCE(cl.paid_amount, 0)::text AS paid_amount,
            ep.created_at
     FROM earner_profiles ep
     JOIN app_users u ON u.id = ep.user_id
     LEFT JOIN earner_payout_accounts pa ON pa.earner_user_id = ep.user_id
     LEFT JOIN (
       SELECT earner_user_id,
              COUNT(*) AS links_count,
              SUM(clicks_count) AS clicks_count,
              SUM(leads_count) AS leads_count,
              SUM(conversions_count) AS conversions_count
       FROM affiliate_links
       GROUP BY earner_user_id
     ) al ON al.earner_user_id = ep.user_id
     LEFT JOIN (
       SELECT recipient_user_id,
              SUM(CASE WHEN status = 'pending' THEN net_payout_amount ELSE 0 END) AS pending_amount,
              SUM(CASE WHEN status = 'eligible' THEN net_payout_amount ELSE 0 END) AS eligible_amount,
              SUM(CASE WHEN status = 'approved' THEN net_payout_amount ELSE 0 END) AS approved_amount,
              SUM(CASE WHEN status = 'paid' THEN net_payout_amount ELSE 0 END) AS paid_amount
       FROM commission_ledger
       WHERE recipient_role = 'EARNER'
       GROUP BY recipient_user_id
     ) cl ON cl.recipient_user_id = ep.user_id
     ORDER BY ep.created_at DESC`
  );

  return NextResponse.json({
    earners: res.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      fullName: r.full_name,
      email: r.email,
      phone: r.phone,
      city: r.city,
      bio: r.bio,
      socialLinks: r.social_links || {},
      referralCode: r.referral_code,
      status: r.status,
      rejectionReason: r.rejection_reason,
      accountStatus: r.account_status,
      payoutStatus: r.payout_status,
      accountNumberMasked: r.account_number_last4 ? `••••${r.account_number_last4}` : null,
      ifscCode: r.ifsc_code,
      panMasked: r.pan_masked,
      gstin: r.gstin,
      linksCount: Number(r.links_count),
      clicksCount: Number(r.clicks_count),
      leadsCount: Number(r.leads_count),
      conversionsCount: Number(r.conversions_count),
      pendingAmount: Number(r.pending_amount),
      eligibleAmount: Number(r.eligible_amount),
      approvedAmount: Number(r.approved_amount),
      paidAmount: Number(r.paid_amount),
      createdAt: r.created_at.toISOString(),
    })),
  });
}

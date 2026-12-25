import { NextResponse } from "next/server";
import { z } from "zod";
import { promoteEligibleCommissions } from "@/lib/commissions";
import { requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

const actionSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["eligible", "approved", "rejected", "voided", "reversed"]),
  notes: z.string().trim().max(300).optional(),
});

export async function GET(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const roleFilter = (searchParams.get("role") || "all").toUpperCase();
  const statusFilter = (searchParams.get("status") || "all").toLowerCase();
  const typeFilter = (searchParams.get("type") || "all").toLowerCase();

  const pool = await ensureHostSchema();
  await promoteEligibleCommissions(pool);

  const clauses: string[] = [];
  const params: unknown[] = [];

  if (roleFilter === "HOST" || roleFilter === "EARNER") {
    params.push(roleFilter);
    clauses.push(`cl.recipient_role = $${params.length}`);
  }
  if (
    ["pending", "eligible", "approved", "paid", "rejected", "reversed", "voided"].includes(statusFilter)
  ) {
    params.push(statusFilter);
    clauses.push(`cl.status = $${params.length}`);
  }
  if (
    [
      "host_platform_fee",
      "earner_affiliate",
      "host_property_referral",
      "host_recruitment",
    ].includes(typeFilter)
  ) {
    params.push(typeFilter);
    clauses.push(`cl.commission_type = $${params.length}`);
  }

  clauses.push(`(cl.booking_id IS NULL OR cb.payment_status = 'paid')`);
  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

  const res = await pool.query<{
    id: string;
    commission_type: string;
    commission_source: string;
    source_channel: string | null;
    booking_reference: string | null;
    listing_title: string | null;
    service_type: string | null;
    owner_type: string | null;
    recipient_role: string;
    recipient_user_id: string;
    recipient_name: string | null;
    recipient_email: string | null;
    recipient_code: string | null;
    gross_item_amount: number;
    rule_calculation_type: string;
    rule_percent: string;
    rule_fixed_amount: number;
    commission_amount: number;
    net_payout_amount: number;
    status: string;
    eligible_at: Date | null;
    reversal_reason: string | null;
    notes: string | null;
    created_at: Date;
  }>(
    `SELECT cl.id, cl.commission_type, cl.commission_source, cl.source_channel,
            cl.booking_reference, cl.listing_title, cl.service_type, cl.owner_type,
            cl.recipient_role, cl.recipient_user_id,
            COALESCE(ep.full_name, hp.full_name) AS recipient_name,
            COALESCE(ep.email, hp.email) AS recipient_email,
            COALESCE(ep.referral_code, hp.referral_code) AS recipient_code,
            cl.gross_item_amount, cl.rule_calculation_type, cl.rule_percent,
            cl.rule_fixed_amount, cl.commission_amount, cl.net_payout_amount,
            cl.status, cl.eligible_at, cl.reversal_reason, cl.notes, cl.created_at
     FROM commission_ledger cl
     LEFT JOIN customer_bookings cb ON cb.id = cl.booking_id
     LEFT JOIN earner_profiles ep ON ep.user_id = cl.recipient_user_id AND cl.recipient_role = 'EARNER'
     LEFT JOIN host_profiles hp ON hp.user_id = cl.recipient_user_id AND cl.recipient_role = 'HOST'
     ${where}
     ORDER BY cl.created_at DESC
     LIMIT 300`,
    params
  );

  return NextResponse.json({
    entries: res.rows.map((r) => ({
      id: r.id,
      commissionType: r.commission_type,
      commissionSource: r.commission_source,
      sourceChannel: r.source_channel || "direct",
      bookingReference: r.booking_reference,
      listingTitle: r.listing_title,
      serviceType: r.service_type,
      ownerType: r.owner_type,
      recipientRole: r.recipient_role,
      recipientUserId: r.recipient_user_id,
      recipientName: r.recipient_name || "Unknown",
      recipientEmail: r.recipient_email || "",
      recipientCode: r.recipient_code || "",
      grossItemAmount: r.gross_item_amount,
      ruleCalculationType: r.rule_calculation_type,
      rulePercent: Number(r.rule_percent) || 0,
      ruleFixedAmount: r.rule_fixed_amount,
      commissionAmount: r.commission_amount,
      netPayoutAmount: r.net_payout_amount,
      status: r.status,
      eligibleAt: r.eligible_at ? r.eligible_at.toISOString() : null,
      reversalReason: r.reversal_reason,
      notes: r.notes,
      createdAt: r.created_at.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid action." },
      { status: 400 }
    );
  }

  if (
    (parsed.data.status === "rejected" || parsed.data.status === "voided") &&
    (!parsed.data.notes || parsed.data.notes.trim().length < 3)
  ) {
    return NextResponse.json(
      { error: "Please provide a reason (at least 3 characters) when rejecting a referral." },
      { status: 400 }
    );
  }

  const pool = await ensureHostSchema();
  const existingRes = await pool.query<{
    id: string;
    status: string;
    booking_id: string | null;
    payment_status: string | null;
  }>(
    `SELECT cl.id, cl.status, cl.booking_id, cb.payment_status
     FROM commission_ledger cl
     LEFT JOIN customer_bookings cb ON cb.id = cl.booking_id
     WHERE cl.id = $1
     LIMIT 1`,
    [parsed.data.id]
  );

  const existing = existingRes.rows[0];
  if (!existing) {
    return NextResponse.json({ error: "Ledger entry not found." }, { status: 404 });
  }
  if (existing.status === "paid") {
    return NextResponse.json(
      { error: "Already paid ledger entries cannot be modified." },
      { status: 400 }
    );
  }
  if (existing.booking_id && existing.payment_status !== "paid") {
    return NextResponse.json(
      {
        error:
          "Referrals can only be approved, rejected, or voided after the customer has completed payment.",
      },
      { status: 400 }
    );
  }

  const res = await pool.query<{ id: string }>(
    `UPDATE commission_ledger
     SET status = $1,
         reversal_reason = CASE
           WHEN $1 IN ('rejected', 'voided', 'reversed') THEN COALESCE($2, reversal_reason)
           WHEN $1 IN ('approved', 'eligible') THEN NULL
           ELSE reversal_reason
         END,
         notes = CASE WHEN $2 IS NOT NULL THEN COALESCE(notes, '') || ' [' || $2 || ']' ELSE notes END,
         updated_at = NOW()
     WHERE id = $3 AND status != 'paid'
     RETURNING id`,
    [parsed.data.status, parsed.data.notes ?? null, parsed.data.id]
  );

  if (!res.rows[0]) {
    return NextResponse.json(
      { error: "Ledger entry not found or already paid." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, status: parsed.data.status });
}

import { NextResponse } from "next/server";
import { getRecipientBalanceSummary } from "@/lib/commissions";
import { requireEarnerSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

export async function GET(request: Request) {
  const session = await requireEarnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = (searchParams.get("status") || "all").toLowerCase();

  const pool = await ensureHostSchema();
  const balances = await getRecipientBalanceSummary(pool, "EARNER", session.userId, [
    "earner_affiliate",
  ]);

  const params: unknown[] = [session.userId];
  let whereStatus = "";
  if (
    ["pending", "eligible", "approved", "paid", "rejected", "reversed", "voided"].includes(statusFilter)
  ) {
    params.push(statusFilter);
    whereStatus = "AND cl.status = $2";
  }

  const res = await pool.query<{
    id: string;
    commission_type: string;
    commission_source: string;
    source_channel: string | null;
    booking_reference: string | null;
    listing_title: string | null;
    listing_slug: string | null;
    service_type: string | null;
    owner_type: string | null;
    gross_item_amount: number;
    rule_calculation_type: string;
    rule_percent: string;
    rule_fixed_amount: number;
    commission_amount: number;
    status: string;
    eligible_at: Date | null;
    reversal_reason: string | null;
    notes: string | null;
    created_at: Date;
    booking_status: string | null;
  }>(
    `SELECT cl.id, cl.commission_type, cl.commission_source, cl.source_channel,
            cl.booking_reference, cl.listing_title, cl.listing_slug, cl.service_type,
            cl.owner_type, cl.gross_item_amount, cl.rule_calculation_type,
            cl.rule_percent, cl.rule_fixed_amount, cl.commission_amount,
            cl.status, cl.eligible_at, cl.reversal_reason, cl.notes, cl.created_at,
            cb.status AS booking_status
     FROM commission_ledger cl
     LEFT JOIN customer_bookings cb ON cb.id = cl.booking_id
     WHERE cl.recipient_role = 'EARNER'
       AND cl.recipient_user_id = $1
       AND (cl.booking_id IS NULL OR cb.payment_status = 'paid')
       ${whereStatus}
     ORDER BY cl.created_at DESC
     LIMIT 200`,
    params
  );

  return NextResponse.json({
    balances,
    commissions: res.rows.map((r) => ({
      id: r.id,
      commissionType: r.commission_type,
      commissionSource: r.commission_source,
      sourceChannel: r.source_channel || "direct",
      bookingReference: r.booking_reference,
      bookingStatus: r.booking_status,
      listingTitle: r.listing_title,
      listingSlug: r.listing_slug,
      serviceType: r.service_type,
      ownerType: r.owner_type,
      grossItemAmount: r.gross_item_amount,
      ruleCalculationType: r.rule_calculation_type,
      rulePercent: Number(r.rule_percent) || 0,
      ruleFixedAmount: r.rule_fixed_amount,
      commissionAmount: r.commission_amount,
      status: r.status,
      eligibleAt: r.eligible_at ? r.eligible_at.toISOString() : null,
      reversalReason: r.reversal_reason,
      notes: r.notes,
      createdAt: r.created_at.toISOString(),
    })),
  });
}

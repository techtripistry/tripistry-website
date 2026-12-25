import { NextResponse } from "next/server";
import { requireEarnerSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

export async function GET() {
  const session = await requireEarnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    payout_request_id: string | null;
    gross_amount: number;
    other_deductions: number;
    other_deduction_notes: string | null;
    net_payable_amount: number;
    gst_applicable: boolean;
    gst_percent: string;
    gst_amount: number;
    recipient_gstin: string | null;
    payment_date: string;
    payment_method: string;
    transaction_reference: string;
    admin_notes: string | null;
    created_at: Date;
  }>(
    `SELECT id, payout_request_id, gross_amount,
            other_deductions, other_deduction_notes, net_payable_amount,
            gst_applicable, gst_percent, gst_amount, recipient_gstin,
            payment_date::text, payment_method, transaction_reference,
            admin_notes, created_at
     FROM manual_payout_records
     WHERE recipient_role = 'EARNER' AND recipient_user_id = $1
     ORDER BY payment_date DESC, created_at DESC`,
    [session.userId]
  );

  return NextResponse.json({
    payouts: res.rows.map((r) => ({
      id: r.id,
      payoutRequestId: r.payout_request_id,
      grossAmount: r.gross_amount,
      otherDeductions: r.other_deductions,
      otherDeductionNotes: r.other_deduction_notes,
      netPayableAmount: r.net_payable_amount,
      gstApplicable: r.gst_applicable,
      gstPercent: Number(r.gst_percent) || 0,
      gstAmount: r.gst_amount,
      recipientGstin: r.recipient_gstin,
      paymentDate: r.payment_date,
      paymentMethod: r.payment_method,
      transactionReference: r.transaction_reference,
      adminNotes: r.admin_notes,
      createdAt: r.created_at.toISOString(),
    })),
  });
}

import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema, withHostTransaction } from "@/lib/host-db";
import { sendPayoutPaidEmail } from "@/lib/host-emails";
import { calculateManualPayoutBreakdown } from "@/lib/referrals";

const recordPayoutSchema = z.object({
  payoutRequestId: z.string().uuid().optional().nullable(),
  recipientRole: z.enum(["HOST", "EARNER"]),
  recipientUserId: z.string().uuid(),
  grossAmount: z.coerce.number().int().min(1, "Gross amount must be greater than 0."),
  otherDeductions: z.coerce.number().int().min(0).default(0),
  otherDeductionNotes: z.string().trim().max(200).optional(),
  gstApplicable: z.boolean().default(false),
  gstPercent: z.coerce.number().min(0).max(100).default(0),
  recipientGstin: z.string().trim().max(20).optional(),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD payment date."),
  paymentMethod: z.enum([
    "bank_transfer",
    "upi",
    "neft",
    "rtgs",
    "imps",
    "cheque",
    "cash",
    "other",
  ]),
  transactionReference: z.string().trim().min(2, "Transaction reference is required.").max(120),
  adminNotes: z.string().trim().max(400).optional(),
});

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }

  const pool = await ensureHostSchema();
  const [requestsRes, recordsRes, summaryRes] = await Promise.all([
    pool.query<{
      id: string;
      request_code: string;
      recipient_role: "HOST" | "EARNER";
      recipient_user_id: string;
      recipient_name: string | null;
      recipient_email: string | null;
      recipient_code: string | null;
      gross_requested_amount: number;
      status: string;
      payout_snapshot: Record<string, unknown> | null;
      recipient_note: string | null;
      admin_note: string | null;
      rejection_reason: string | null;
      paid_at: Date | null;
      created_at: Date;
    }>(
      `SELECT pr.id, pr.request_code, pr.recipient_role, pr.recipient_user_id,
              COALESCE(ep.full_name, hp.full_name) AS recipient_name,
              COALESCE(ep.email, hp.email) AS recipient_email,
              COALESCE(ep.referral_code, hp.referral_code) AS recipient_code,
              pr.gross_requested_amount, pr.status, pr.payout_snapshot,
              pr.recipient_note, pr.admin_note, pr.rejection_reason, pr.paid_at, pr.created_at
       FROM payout_requests pr
       LEFT JOIN earner_profiles ep ON ep.user_id = pr.recipient_user_id AND pr.recipient_role = 'EARNER'
       LEFT JOIN host_profiles hp ON hp.user_id = pr.recipient_user_id AND pr.recipient_role = 'HOST'
       ORDER BY pr.created_at DESC`
    ),
    pool.query<{
      id: string;
      payout_request_id: string | null;
      recipient_role: "HOST" | "EARNER";
      recipient_user_id: string;
      recipient_name: string | null;
      recipient_email: string | null;
      recipient_code: string | null;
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
      processed_by_email: string;
      created_at: Date;
    }>(
      `SELECT mpr.id, mpr.payout_request_id, mpr.recipient_role, mpr.recipient_user_id,
              COALESCE(ep.full_name, hp.full_name) AS recipient_name,
              COALESCE(ep.email, hp.email) AS recipient_email,
              COALESCE(ep.referral_code, hp.referral_code) AS recipient_code,
              mpr.gross_amount,
              mpr.other_deductions, mpr.other_deduction_notes, mpr.net_payable_amount,
              mpr.gst_applicable, mpr.gst_percent, mpr.gst_amount, mpr.recipient_gstin,
              mpr.payment_date::text, mpr.payment_method, mpr.transaction_reference,
              mpr.admin_notes, mpr.processed_by_email, mpr.created_at
       FROM manual_payout_records mpr
       LEFT JOIN earner_profiles ep ON ep.user_id = mpr.recipient_user_id AND mpr.recipient_role = 'EARNER'
       LEFT JOIN host_profiles hp ON hp.user_id = mpr.recipient_user_id AND mpr.recipient_role = 'HOST'
       ORDER BY mpr.payment_date DESC, mpr.created_at DESC`
    ),
    pool.query<{
      status: string;
      total: string;
    }>(
      `SELECT status, COALESCE(SUM(net_payout_amount), 0)::text AS total
       FROM commission_ledger
       GROUP BY status`
    ),
  ]);

  const totals = {
    pending: 0,
    eligible: 0,
    approved: 0,
    paid: 0,
  };
  for (const row of summaryRes.rows) {
    if (row.status in totals) {
      totals[row.status as keyof typeof totals] = Number(row.total) || 0;
    }
  }

  return NextResponse.json({
    totals,
    requests: requestsRes.rows.map((r) => ({
      id: r.id,
      requestCode: r.request_code,
      recipientRole: r.recipient_role,
      recipientUserId: r.recipient_user_id,
      recipientName: r.recipient_name || "Unknown",
      recipientEmail: r.recipient_email || "",
      recipientCode: r.recipient_code || "",
      grossRequestedAmount: r.gross_requested_amount,
      status: r.status,
      payoutSnapshot: r.payout_snapshot,
      recipientNote: r.recipient_note,
      adminNote: r.admin_note,
      rejectionReason: r.rejection_reason,
      paidAt: r.paid_at ? r.paid_at.toISOString() : null,
      createdAt: r.created_at.toISOString(),
    })),
    records: recordsRes.rows.map((r) => ({
      id: r.id,
      payoutRequestId: r.payout_request_id,
      recipientRole: r.recipient_role,
      recipientUserId: r.recipient_user_id,
      recipientName: r.recipient_name || "Unknown",
      recipientEmail: r.recipient_email || "",
      recipientCode: r.recipient_code || "",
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
      processedByEmail: r.processed_by_email,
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

  const parsed = recordPayoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payout details." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const breakdown = calculateManualPayoutBreakdown({
    grossAmount: d.grossAmount,
    otherDeductions: d.otherDeductions,
    gstApplicable: d.gstApplicable,
    gstPercent: d.gstPercent,
  });

  if (breakdown.otherDeductions > breakdown.grossAmount) {
    return NextResponse.json(
      { error: "Total deductions cannot exceed gross amount." },
      { status: 400 }
    );
  }

  const payoutRecordId = crypto.randomUUID();

  try {
    const recipient = await withHostTransaction(async (client) => {
      // Serialize manual payouts per recipient to prevent concurrent double-payouts
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `payout-record:${d.recipientRole}:${d.recipientUserId}`,
      ]);

      if (d.payoutRequestId) {
        const reqRes = await client.query<{ status: string }>(
          "SELECT status FROM payout_requests WHERE id = $1 FOR UPDATE",
          [d.payoutRequestId]
        );
        const reqRow = reqRes.rows[0];
        if (!reqRow) throw new Error("REQUEST_NOT_FOUND");
        if (reqRow.status === "paid") throw new Error("ALREADY_PAID");
        if (reqRow.status === "rejected" || reqRow.status === "cancelled") {
          throw new Error("REQUEST_CLOSED");
        }
      }

      // Lock eligible/approved ledger rows and validate available balance before recording payout
      const ledgerRows = await client.query<{
        id: string;
        commission_type: string;
        commission_source: string;
        source_channel: string | null;
        booking_id: string | null;
        booking_reference: string | null;
        listing_slug: string | null;
        listing_title: string | null;
        owner_type: string | null;
        service_type: string | null;
        category: string | null;
        affiliate_link_id: string | null;
        host_referral_code: string | null;
        gross_item_amount: number;
        rule_calculation_type: string;
        rule_percent: string;
        rule_fixed_amount: number;
        commission_amount: number;
        net_payout_amount: number;
      }>(
        `SELECT id, commission_type, commission_source, source_channel,
                booking_id, booking_reference, listing_slug, listing_title,
                owner_type, service_type, category, affiliate_link_id, host_referral_code,
                gross_item_amount, rule_calculation_type, rule_percent, rule_fixed_amount,
                commission_amount, net_payout_amount
         FROM commission_ledger
         WHERE recipient_role = $1
           AND recipient_user_id = $2
           AND status IN ('approved', 'eligible')
         ORDER BY created_at ASC
         FOR UPDATE`,
        [d.recipientRole, d.recipientUserId]
      );

      const availableBalance = ledgerRows.rows.reduce(
        (sum, row) => sum + Number(row.net_payout_amount || 0),
        0
      );
      if (breakdown.grossAmount > availableBalance) {
        throw new Error(`INSUFFICIENT_LEDGER:${availableBalance}`);
      }

      const profileRes =
        d.recipientRole === "EARNER"
          ? await client.query<{ full_name: string; email: string }>(
              "SELECT full_name, email FROM earner_profiles WHERE user_id = $1 LIMIT 1",
              [d.recipientUserId]
            )
          : await client.query<{ full_name: string; email: string }>(
              "SELECT full_name, email FROM host_profiles WHERE user_id = $1 LIMIT 1",
              [d.recipientUserId]
            );
      if (!profileRes.rows[0]) throw new Error("RECIPIENT_NOT_FOUND");

      await client.query(
        `INSERT INTO manual_payout_records (
          id, payout_request_id, recipient_role, recipient_user_id,
          gross_amount, other_deductions, other_deduction_notes,
          net_payable_amount, gst_applicable, gst_percent, gst_amount, recipient_gstin,
          payment_date, payment_method, transaction_reference, admin_notes, processed_by_email
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13::date, $14, $15, $16, $17
        )`,
        [
          payoutRecordId,
          d.payoutRequestId || null,
          d.recipientRole,
          d.recipientUserId,
          breakdown.grossAmount,
          breakdown.otherDeductions,
          d.otherDeductionNotes || null,
          breakdown.netPayableAmount,
          breakdown.gstApplicable,
          breakdown.gstPercent,
          breakdown.gstAmount,
          d.recipientGstin || null,
          d.paymentDate,
          d.paymentMethod,
          d.transactionReference,
          d.adminNotes || null,
          session.email,
        ]
      );

      if (d.payoutRequestId) {
        await client.query(
          `UPDATE payout_requests
           SET status = 'paid',
               paid_at = NOW(),
               admin_note = COALESCE($1, admin_note),
               reviewed_by_email = COALESCE(reviewed_by_email, $2),
               reviewed_at = COALESCE(reviewed_at, NOW()),
               updated_at = NOW()
           WHERE id = $3`,
          [d.adminNotes || null, session.email, d.payoutRequestId]
        );
      }

      // Mark eligible/approved ledger rows up to grossAmount as paid (FIFO).
      // If a single row exceeds the remaining payout amount, split it cleanly so no double-payout is possible.
      let remaining = breakdown.grossAmount;
      for (const row of ledgerRows.rows) {
        if (remaining <= 0) break;
        if (row.net_payout_amount <= remaining) {
          await client.query(
            `UPDATE commission_ledger
             SET status = 'paid',
                 payout_request_id = COALESCE($1, payout_request_id),
                 payout_record_id = $2,
                 updated_at = NOW()
             WHERE id = $3`,
            [d.payoutRequestId || null, payoutRecordId, row.id]
          );
          remaining -= row.net_payout_amount;
        } else {
          // Split partially paid row: keep remainder eligible and record paid slice cleanly
          const unpaidRemainder = row.net_payout_amount - remaining;
          await client.query(
            `UPDATE commission_ledger
             SET net_payout_amount = $1,
                 notes = COALESCE(notes, '') || ' [Split: ₹' || $2 || ' paid in payout ' || $3 || ']',
                 updated_at = NOW()
             WHERE id = $4`,
            [unpaidRemainder, remaining, d.transactionReference, row.id]
          );
          await client.query(
            `INSERT INTO commission_ledger (
              id, commission_type, commission_source, source_channel,
              booking_id, booking_reference, listing_slug, listing_title,
              owner_type, service_type, category, recipient_role, recipient_user_id,
              affiliate_link_id, host_referral_code, gross_item_amount,
              rule_calculation_type, rule_percent, rule_fixed_amount,
              commission_amount, net_payout_amount, status,
              payout_request_id, payout_record_id, notes
            ) VALUES (
              $1, $2, $3, $4,
              NULL, $5, $6, $7,
              $8, $9, $10, $11, $12,
              $13, $14, $15,
              $16, $17, $18,
              $19, $19, 'paid',
              $20, $21, $22
            )`,
            [
              crypto.randomUUID(),
              row.commission_type,
              row.commission_source,
              row.source_channel,
              row.booking_reference,
              row.listing_slug,
              row.listing_title,
              row.owner_type,
              row.service_type,
              row.category,
              d.recipientRole,
              d.recipientUserId,
              row.affiliate_link_id,
              row.host_referral_code,
              row.gross_item_amount,
              row.rule_calculation_type,
              row.rule_percent,
              row.rule_fixed_amount,
              remaining,
              d.payoutRequestId || null,
              payoutRecordId,
              `Partial payout slice (ref: ${d.transactionReference}) from ledger ${row.id}`,
            ]
          );
          remaining = 0;
        }
      }

      return profileRes.rows[0];
    });

    void sendPayoutPaidEmail({
      payoutRecordId,
      recipientUserId: d.recipientUserId,
      recipientRole: d.recipientRole,
      recipientName: recipient.full_name,
      recipientEmail: recipient.email,
      grossAmount: breakdown.grossAmount,
      otherDeductions: breakdown.otherDeductions,
      otherDeductionNotes: d.otherDeductionNotes || null,
      netPayableAmount: breakdown.netPayableAmount,
      gstApplicable: breakdown.gstApplicable,
      gstPercent: breakdown.gstPercent,
      gstAmount: breakdown.gstAmount,
      recipientGstin: d.recipientGstin || null,
      paymentDate: d.paymentDate,
      paymentMethod: d.paymentMethod,
      transactionReference: d.transactionReference,
      adminNotes: d.adminNotes || null,
    });

    return NextResponse.json(
      { ok: true, payoutRecordId, breakdown },
      { status: 201 }
    );
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "REQUEST_NOT_FOUND") {
      return NextResponse.json({ error: "Payout request not found." }, { status: 404 });
    }
    if (code === "ALREADY_PAID") {
      return NextResponse.json({ error: "This payout request is already marked as paid." }, { status: 409 });
    }
    if (code === "REQUEST_CLOSED") {
      return NextResponse.json({ error: "This payout request is closed." }, { status: 400 });
    }
    if (code === "RECIPIENT_NOT_FOUND") {
      return NextResponse.json({ error: "Recipient profile not found." }, { status: 404 });
    }
    if (code.startsWith("INSUFFICIENT_LEDGER:")) {
      const avail = code.split(":")[1] || "0";
      return NextResponse.json(
        { error: `Gross payout exceeds eligible/approved ledger balance (₹${avail}).` },
        { status: 400 }
      );
    }
    console.error("Record manual payout error:", err);
    return NextResponse.json({ error: "Unable to record manual payout." }, { status: 500 });
  }
}

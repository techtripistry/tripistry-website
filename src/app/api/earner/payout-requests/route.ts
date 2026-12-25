import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getRecipientBalanceSummary } from "@/lib/commissions";
import { requireApprovedEarnerSession, requireEarnerSession } from "@/lib/host-auth";
import { ensureHostSchema, withHostTransaction } from "@/lib/host-db";
import { sendPayoutRequestSubmittedAdminEmail } from "@/lib/host-emails";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";
import { generatePayoutRequestCode, getReferralSettings } from "@/lib/referrals";

const requestSchema = z.object({
  amount: z.coerce.number().int().min(1, "Enter a valid payout amount."),
  note: z.string().trim().max(300).optional(),
});

export async function GET() {
  const session = await requireEarnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    request_code: string;
    gross_requested_amount: number;
    status: string;
    recipient_note: string | null;
    admin_note: string | null;
    rejection_reason: string | null;
    paid_at: Date | null;
    created_at: Date;
  }>(
    `SELECT id, request_code, gross_requested_amount, status, recipient_note,
            admin_note, rejection_reason, paid_at, created_at
     FROM payout_requests
     WHERE recipient_role = 'EARNER' AND recipient_user_id = $1
     ORDER BY created_at DESC`,
    [session.userId]
  );

  return NextResponse.json({
    requests: res.rows.map((r) => ({
      id: r.id,
      requestCode: r.request_code,
      grossRequestedAmount: r.gross_requested_amount,
      status: r.status,
      recipientNote: r.recipient_note,
      adminNote: r.admin_note,
      rejectionReason: r.rejection_reason,
      paidAt: r.paid_at ? r.paid_at.toISOString() : null,
      createdAt: r.created_at.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.contactInquiry);
  if (limited) return limited;

  const auth = await requireApprovedEarnerSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request payload." },
      { status: 400 }
    );
  }

  const pool = await ensureHostSchema();
  const settings = await getReferralSettings();
  const amount = Math.round(parsed.data.amount);

  if (amount < settings.minPayoutAmount) {
    return NextResponse.json(
      { error: `Minimum payout request amount is ₹${settings.minPayoutAmount}.` },
      { status: 400 }
    );
  }

  const balancesPrecheck = await getRecipientBalanceSummary(pool, "EARNER", auth.session.userId, [
    "earner_affiliate",
  ]);
  if (amount > balancesPrecheck.availableToRequest) {
    return NextResponse.json(
      {
        error: `Requested amount exceeds your eligible/approved available balance (₹${balancesPrecheck.availableToRequest}).`,
      },
      { status: 400 }
    );
  }

  const bankRes = await pool.query<{
    bank_name: string;
    account_number_last4: string;
    ifsc_code: string;
    upi_id_masked: string | null;
    gstin: string | null;
    verification_status: string;
  }>(
    `SELECT bank_name, account_number_last4, ifsc_code, upi_id_masked, gstin, verification_status
     FROM earner_payout_accounts
     WHERE earner_user_id = $1
     LIMIT 1`,
    [auth.session.userId]
  );

  const profileRes = await pool.query<{ full_name: string; email: string }>(
    "SELECT full_name, email FROM earner_profiles WHERE user_id = $1 LIMIT 1",
    [auth.session.userId]
  );

  const requestId = crypto.randomUUID();
  const requestCode = generatePayoutRequestCode();
  const payoutSnapshot = bankRes.rows[0]
    ? {
        bankName: bankRes.rows[0].bank_name,
        accountNumberMasked: `••••${bankRes.rows[0].account_number_last4}`,
        ifscCode: bankRes.rows[0].ifsc_code,
        upiIdMasked: bankRes.rows[0].upi_id_masked,
        gstin: bankRes.rows[0].gstin,
        verificationStatus: bankRes.rows[0].verification_status,
      }
    : null;

  try {
    await withHostTransaction(async (client) => {
      // Serialize concurrent payout requests per user to prevent TOCTOU double-request
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `payout-req:EARNER:${auth.session.userId}`,
      ]);
      const availRes = await client.query<{ eligible_total: string }>(
        `SELECT COALESCE(SUM(net_payout_amount), 0)::text AS eligible_total
         FROM commission_ledger
         WHERE recipient_role = 'EARNER'
           AND recipient_user_id = $1
           AND commission_type = 'earner_affiliate'
           AND status IN ('eligible', 'approved')`,
        [auth.session.userId]
      );
      const reservedRes = await client.query<{ reserved_total: string }>(
        `SELECT COALESCE(SUM(gross_requested_amount), 0)::text AS reserved_total
         FROM payout_requests
         WHERE recipient_role = 'EARNER'
           AND recipient_user_id = $1
           AND status IN ('pending', 'approved')`,
        [auth.session.userId]
      );
      const availableNow = Math.max(
        0,
        Number(availRes.rows[0]?.eligible_total || 0) -
          Number(reservedRes.rows[0]?.reserved_total || 0)
      );
      if (amount > availableNow) {
        throw new Error(`INSUFFICIENT_BALANCE:${availableNow}`);
      }

      await client.query(
        `INSERT INTO payout_requests (
          id, request_code, recipient_role, recipient_user_id,
          gross_requested_amount, status, payout_snapshot, recipient_note
        ) VALUES ($1, $2, 'EARNER', $3, $4, 'pending', $5::jsonb, $6)`,
        [
          requestId,
          requestCode,
          auth.session.userId,
          amount,
          payoutSnapshot ? JSON.stringify(payoutSnapshot) : null,
          parsed.data.note || null,
        ]
      );
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("INSUFFICIENT_BALANCE:")) {
      const avail = err.message.split(":")[1] || "0";
      return NextResponse.json(
        { error: `Requested amount exceeds your available balance (₹${avail}).` },
        { status: 400 }
      );
    }
    throw err;
  }

  if (profileRes.rows[0]) {
    void sendPayoutRequestSubmittedAdminEmail({
      requestId,
      requestCode,
      recipientRole: "EARNER",
      recipientName: profileRes.rows[0].full_name,
      recipientEmail: profileRes.rows[0].email,
      referralCode: auth.referralCode,
      grossRequestedAmount: amount,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      request: {
        id: requestId,
        requestCode,
        grossRequestedAmount: amount,
        status: "pending",
      },
    },
    { status: 201 }
  );
}

import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  encryptSensitive,
  maskAccountNumber,
  maskPan,
  maskUpi,
} from "@/lib/crypto-vault";
import { requireHostSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

const payoutSchema = z.object({
  accountHolderName: z.string().trim().min(2, "Account holder name is required."),
  bankName: z.string().trim().min(2, "Bank name is required."),
  accountType: z.enum(["savings", "current"]).default("savings"),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{9,18}$/, "Bank account number must be 9 to 18 digits."),
  ifscCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC code (e.g. HDFC0001234)."),
  upiId: z.string().trim().optional(),
  panNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Enter a valid 10-character PAN (e.g. ABCDE1234F)."),
  gstin: z.string().trim().toUpperCase().optional(),
  kycDocumentUrl: z.string().trim().optional(),
  consentAccepted: z.literal(true, {
    error: "Please accept consent for payout verification and DPDP compliance.",
  }),
});

export async function GET() {
  const session = await requireHostSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    account_holder_name: string;
    bank_name: string;
    account_type: string;
    account_number_last4: string;
    ifsc_code: string;
    upi_id_masked: string | null;
    pan_masked: string;
    gstin: string | null;
    kyc_document_url: string | null;
    verification_status: string;
    consent_accepted_at: Date | null;
    updated_at: Date;
  }>(
    `SELECT id, account_holder_name, bank_name, account_type, account_number_last4,
            ifsc_code, upi_id_masked, pan_masked, gstin, kyc_document_url,
            verification_status, consent_accepted_at, updated_at
     FROM host_payout_accounts
     WHERE host_user_id = $1
     LIMIT 1`,
    [session.userId]
  );

  const row = res.rows[0];
  if (!row) {
    return NextResponse.json({ payoutAccount: null });
  }

  return NextResponse.json({
    payoutAccount: {
      id: row.id,
      accountHolderName: row.account_holder_name,
      bankName: row.bank_name,
      accountType: row.account_type,
      accountNumberMasked: `••••${row.account_number_last4}`,
      ifscCode: row.ifsc_code,
      upiIdMasked: row.upi_id_masked,
      panMasked: row.pan_masked,
      gstin: row.gstin,
      kycDocumentUrl: row.kyc_document_url,
      verificationStatus: row.verification_status,
      consentAcceptedAt: row.consent_accepted_at,
      updatedAt: row.updated_at,
    },
  });
}

export async function PUT(request: Request) {
  const session = await requireHostSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = payoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payout details." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const accountNumberEncrypted = encryptSensitive(d.accountNumber);
  const accountLast4 = d.accountNumber.slice(-4);
  const panEncrypted = encryptSensitive(d.panNumber);
  const panMasked = maskPan(d.panNumber);
  const upiEncrypted = d.upiId ? encryptSensitive(d.upiId) : null;
  const upiMasked = d.upiId ? maskUpi(d.upiId) : null;

  const pool = await ensureHostSchema();
  await pool.query(
    `INSERT INTO host_payout_accounts (
      id, host_user_id, account_holder_name, bank_name, account_type,
      account_number_encrypted, account_number_last4, ifsc_code,
      upi_id_encrypted, upi_id_masked, pan_encrypted, pan_masked,
      gstin, kyc_document_url, verification_status, consent_accepted, consent_accepted_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5,
      $6, $7, $8,
      $9, $10, $11, $12,
      $13, $14, 'pending', TRUE, NOW(), NOW()
    )
    ON CONFLICT (host_user_id) DO UPDATE SET
      account_holder_name = EXCLUDED.account_holder_name,
      bank_name = EXCLUDED.bank_name,
      account_type = EXCLUDED.account_type,
      account_number_encrypted = EXCLUDED.account_number_encrypted,
      account_number_last4 = EXCLUDED.account_number_last4,
      ifsc_code = EXCLUDED.ifsc_code,
      upi_id_encrypted = EXCLUDED.upi_id_encrypted,
      upi_id_masked = EXCLUDED.upi_id_masked,
      pan_encrypted = EXCLUDED.pan_encrypted,
      pan_masked = EXCLUDED.pan_masked,
      gstin = EXCLUDED.gstin,
      kyc_document_url = COALESCE(EXCLUDED.kyc_document_url, host_payout_accounts.kyc_document_url),
      verification_status = 'pending',
      consent_accepted = TRUE,
      consent_accepted_at = NOW(),
      updated_at = NOW()`,
    [
      crypto.randomUUID(),
      session.userId,
      d.accountHolderName,
      d.bankName,
      d.accountType,
      accountNumberEncrypted,
      accountLast4,
      d.ifscCode,
      upiEncrypted,
      upiMasked,
      panEncrypted,
      panMasked,
      d.gstin || null,
      d.kycDocumentUrl || null,
    ]
  );

  return NextResponse.json({
    ok: true,
    payoutAccount: {
      accountHolderName: d.accountHolderName,
      bankName: d.bankName,
      accountType: d.accountType,
      accountNumberMasked: maskAccountNumber(d.accountNumber),
      ifscCode: d.ifscCode,
      upiIdMasked: upiMasked,
      panMasked,
      gstin: d.gstin || null,
      verificationStatus: "pending",
    },
  });
}

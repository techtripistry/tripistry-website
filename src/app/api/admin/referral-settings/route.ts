import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { getReferralSettings } from "@/lib/referrals";

const settingsSchema = z.object({
  cookieDurationDays: z.coerce.number().int().min(1).max(365),
  validationPeriodDays: z.coerce.number().int().min(0).max(90),
  allowSelfReferral: z.boolean().default(false),
  earnerAutoApprove: z.boolean().default(false),
  minPayoutAmount: z.coerce.number().int().min(0).max(1_000_000),
});

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }
  const settings = await getReferralSettings();
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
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

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid referral settings." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const pool = await ensureHostSchema();
  await pool.query(
    `INSERT INTO referral_settings (
      id, cookie_duration_days, attribution_model, validation_period_days,
      allow_self_referral, earner_auto_approve, min_payout_amount,
      updated_by_email, updated_at
    ) VALUES (1, $1, $2, $3, $4, $5, $6, $7, NOW())
    ON CONFLICT (id) DO UPDATE SET
      cookie_duration_days = EXCLUDED.cookie_duration_days,
      attribution_model = EXCLUDED.attribution_model,
      validation_period_days = EXCLUDED.validation_period_days,
      allow_self_referral = EXCLUDED.allow_self_referral,
      earner_auto_approve = EXCLUDED.earner_auto_approve,
      min_payout_amount = EXCLUDED.min_payout_amount,
      updated_by_email = EXCLUDED.updated_by_email,
      updated_at = NOW()`,
    [
      d.cookieDurationDays,
      "last_click",
      d.validationPeriodDays,
      d.allowSelfReferral,
      d.earnerAutoApprove,
      d.minPayoutAmount,
      session.email,
    ]
  );

  const settings = await getReferralSettings();
  return NextResponse.json({ ok: true, settings });
}

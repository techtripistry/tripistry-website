import { NextResponse } from "next/server";
import { z } from "zod";
import { getRecipientBalanceSummary } from "@/lib/commissions";
import { requireEarnerSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { getReferralSettings } from "@/lib/referrals";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(10).max(20).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(600).optional(),
  socialLinks: z
    .object({
      instagram: z.string().trim().max(200).optional(),
      youtube: z.string().trim().max(200).optional(),
      website: z.string().trim().max(200).optional(),
    })
    .optional(),
});

export async function GET() {
  const session = await requireEarnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pool = await ensureHostSchema();
  const [profileRes, statsRes, balances, settings] = await Promise.all([
    pool.query<{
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
      created_at: Date;
    }>(
      `SELECT id, user_id, full_name, email, phone, city, bio, social_links,
              referral_code, status, rejection_reason, created_at
       FROM earner_profiles
       WHERE user_id = $1
       LIMIT 1`,
      [session.userId]
    ),
    pool.query<{
      links_count: string;
      clicks_count: string;
      leads_count: string;
      conversions_count: string;
    }>(
      `SELECT COUNT(*)::text AS links_count,
              COALESCE(SUM(clicks_count), 0)::text AS clicks_count,
              COALESCE(SUM(leads_count), 0)::text AS leads_count,
              COALESCE(SUM(conversions_count), 0)::text AS conversions_count
       FROM affiliate_links
       WHERE earner_user_id = $1`,
      [session.userId]
    ),
    getRecipientBalanceSummary(pool, "EARNER", session.userId, ["earner_affiliate"]),
    getReferralSettings(),
  ]);

  const profile = profileRes.rows[0];
  if (!profile) {
    return NextResponse.json({ error: "Earner profile not found." }, { status: 404 });
  }

  const stats = statsRes.rows[0];
  return NextResponse.json({
    profile: {
      id: profile.id,
      userId: profile.user_id,
      fullName: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      city: profile.city,
      bio: profile.bio,
      socialLinks: profile.social_links || {},
      referralCode: profile.referral_code,
      status: profile.status,
      rejectionReason: profile.rejection_reason,
      createdAt: profile.created_at.toISOString(),
    },
    stats: {
      linksCount: Number(stats?.links_count || 0),
      clicksCount: Number(stats?.clicks_count || 0),
      leadsCount: Number(stats?.leads_count || 0),
      conversionsCount: Number(stats?.conversions_count || 0),
    },
    balances,
    settings: {
      cookieDurationDays: settings.cookieDurationDays,
      validationPeriodDays: settings.validationPeriodDays,
      minPayoutAmount: settings.minPayoutAmount,
    },
  });
}

export async function PATCH(request: Request) {
  const session = await requireEarnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile update." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const pool = await ensureHostSchema();
  await pool.query(
    `UPDATE earner_profiles
     SET full_name = COALESCE($1, full_name),
         phone = COALESCE($2, phone),
         city = COALESCE($3, city),
         bio = COALESCE($4, bio),
         social_links = COALESCE($5::jsonb, social_links),
         updated_at = NOW()
     WHERE user_id = $6`,
    [
      d.fullName ?? null,
      d.phone ?? null,
      d.city ?? null,
      d.bio ?? null,
      d.socialLinks ? JSON.stringify(d.socialLinks) : null,
      session.userId,
    ]
  );

  return NextResponse.json({ ok: true });
}

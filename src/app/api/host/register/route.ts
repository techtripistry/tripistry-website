import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { withHostTransaction } from "@/lib/host-db";
import { hashPassword, setSessionCookie } from "@/lib/host-auth";
import { sendHostWelcomeEmail } from "@/lib/host-emails";
import {
  HOST_OTP_COOKIE,
  HOST_VERIFIED_COOKIE,
  type VerifiedEmailPayload,
  cookieOptions,
  normalizeEmail,
  unsealToken,
} from "@/lib/otp";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";
import { generateUniqueHostReferralCode } from "@/lib/referrals";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required."),
    email: z.string().email("Valid email address is required."),
    phone: z
      .string()
      .trim()
      .refine((v) => {
        const digits = v.replace(/\D/g, "");
        return digits.length >= 10 && digits.length <= 15;
      }, "Please enter a valid 10–15 digit mobile number."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long."),
    confirmPassword: z.string().min(8, "Please confirm your password."),
    acceptedPolicies: z.literal(true, {
      error: "You must accept the Privacy Policy and Terms & Conditions.",
    }),
    offeringCategories: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one offering category."),
    location: z.string().trim().min(2, "Goa neighborhood/location is required."),
    lat: z.number().optional(),
    lng: z.number().optional(),
    listingTitle: z.string().trim().min(3, "Listing title is required."),
    description: z.string().trim().min(10, "Please describe your offering."),
    profileImage: z.string().optional(),
    documents: z.array(z.string().trim().min(1)).default([]),
    referralCode: z.string().trim().toUpperCase().max(20).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.authRegister);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid registration data." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const email = normalizeEmail(data.email);

  const store = await cookies();
  const verified = unsealToken<VerifiedEmailPayload>(
    store.get(HOST_VERIFIED_COOKIE)?.value
  );
  if (!verified || verified.email !== email || Date.now() > verified.exp) {
    return NextResponse.json(
      {
        error:
          "Please verify your email address via the verification link or OTP before submitting.",
      },
      { status: 403 }
    );
  }

  const passwordHash = hashPassword(data.password);
  const userId = crypto.randomUUID();
  const profileId = crypto.randomUUID();
  let hostReferralCode = "";
  let referredByHostCode: string | null = null;

  try {
    await withHostTransaction(async (client) => {
      const existing = await client.query<{ id: string }>(
        "SELECT id FROM app_users WHERE email = $1 LIMIT 1",
        [email]
      );
      if (existing.rows[0]) {
        throw new Error("EMAIL_EXISTS");
      }

      hostReferralCode = await generateUniqueHostReferralCode(client);

      let referrerHostUserId: string | null = null;
      if (data.referralCode && data.referralCode.startsWith("TRP-")) {
        const refRes = await client.query<{
          user_id: string;
          referral_code: string;
        }>(
          `SELECT hp.user_id, hp.referral_code
           FROM host_profiles hp
           JOIN app_users u ON u.id = hp.user_id
           WHERE UPPER(hp.referral_code) = UPPER($1)
             AND hp.status = 'approved'
             AND u.account_status != 'suspended'
           LIMIT 1`,
          [data.referralCode]
        );
        if (refRes.rows[0]) {
          referrerHostUserId = refRes.rows[0].user_id;
          referredByHostCode = refRes.rows[0].referral_code;
        }
      }

      await client.query(
        `INSERT INTO app_users (
          id, email, password_hash, role, email_verified, email_verified_at, account_status
        ) VALUES ($1, $2, $3, 'HOST', TRUE, NOW(), 'pending_review')`,
        [userId, email, passwordHash]
      );

      await client.query(
        `INSERT INTO host_profiles (
          id, user_id, full_name, email, phone, profile_image, offering_categories,
          location, lat, lng, listing_title, description, documents, accepted_policies,
          status, referral_code, referred_by_host_user_id, referred_by_host_code
        ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12, $13::jsonb, TRUE, 'pending_review', $14, $15, $16)`,
        [
          profileId,
          userId,
          data.fullName,
          email,
          data.phone,
          data.profileImage || null,
          JSON.stringify(data.offeringCategories),
          data.location,
          data.lat ?? null,
          data.lng ?? null,
          data.listingTitle,
          data.description,
          JSON.stringify(data.documents || []),
          hostReferralCode,
          referrerHostUserId,
          referredByHostCode,
        ]
      );

      if (referrerHostUserId && referredByHostCode) {
        await client.query(
          `INSERT INTO host_recruitment_referrals (
            id, referrer_host_user_id, referrer_code, referred_host_user_id,
            status, qualification_note
          ) VALUES ($1, $2, $3, $4, 'pending', 'Awaiting admin approval of recruited host')
          ON CONFLICT (referred_host_user_id) DO NOTHING`,
          [crypto.randomUUID(), referrerHostUserId, referredByHostCode, userId]
        );
      }
    });
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }
    console.error("Host registration error:", err);
    return NextResponse.json(
      { error: "Unable to save host registration. Please try again." },
      { status: 500 }
    );
  }

  await setSessionCookie({ userId, email, role: "HOST" });
  store.set(HOST_VERIFIED_COOKIE, "", cookieOptions(0));
  store.set(HOST_OTP_COOKIE, "", cookieOptions(0));

  await sendHostWelcomeEmail({
    userId,
    email,
    fullName: data.fullName,
    listingTitle: data.listingTitle,
    referralCode: hostReferralCode,
  });

  return NextResponse.json(
    {
      ok: true,
      user: { id: userId, email, role: "HOST", emailVerified: true },
      profile: {
        id: profileId,
        fullName: data.fullName,
        email,
        phone: data.phone,
        listingTitle: data.listingTitle,
        referralCode: hostReferralCode,
        referredByHostCode,
        status: "pending_review",
      },
    },
    { status: 201 }
  );
}

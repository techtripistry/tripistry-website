import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, setSessionCookie } from "@/lib/host-auth";
import { withHostTransaction } from "@/lib/host-db";
import { sendEarnerWelcomeEmail } from "@/lib/host-emails";
import {
  HOST_VERIFIED_COOKIE,
  normalizeEmail,
  unsealToken,
  type VerifiedEmailPayload,
} from "@/lib/otp";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";
import {
  generateUniqueEarnerReferralCode,
  getReferralSettings,
} from "@/lib/referrals";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required."),
    email: z.string().email("Please enter a valid email address."),
    phone: z
      .string()
      .trim()
      .refine((v) => {
        const digits = v.replace(/\D/g, "");
        return digits.length >= 10 && digits.length <= 15;
      }, "Please enter a valid 10–15 digit mobile number."),
    city: z.string().trim().min(2, "City is required.").default("Goa"),
    bio: z.string().trim().max(600).optional().default(""),
    socialLinks: z
      .object({
        instagram: z.string().trim().max(200).optional(),
        youtube: z.string().trim().max(200).optional(),
        website: z.string().trim().max(200).optional(),
      })
      .optional(),
    password: z.string().min(8, "Password must be at least 8 characters long."),
    confirmPassword: z.string().min(8, "Please confirm your password."),
    acceptedPolicies: z.literal(true, {
      error: "You must accept the Privacy Policy and Terms & Conditions.",
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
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
  const cookieStore = await cookies();
  const verifiedPayload = unsealToken<VerifiedEmailPayload>(
    cookieStore.get(HOST_VERIFIED_COOKIE)?.value
  );
  const isEmailVerified = Boolean(
    verifiedPayload && verifiedPayload.email === email && Date.now() <= verifiedPayload.exp
  );
  const settings = await getReferralSettings();
  const initialStatus = settings.earnerAutoApprove && isEmailVerified ? "approved" : "pending_review";
  const userId = crypto.randomUUID();
  const profileId = crypto.randomUUID();
  const passwordHash = hashPassword(data.password);
  let referralCode = "";

  try {
    await withHostTransaction(async (client) => {
      // Strictly NO dual roles: any existing account with this email is rejected.
      const existing = await client.query<{ role: string }>(
        "SELECT role FROM app_users WHERE email = $1 LIMIT 1",
        [email]
      );
      if (existing.rows[0]) {
        throw new Error(`EMAIL_EXISTS:${existing.rows[0].role}`);
      }

      referralCode = await generateUniqueEarnerReferralCode(client);

      await client.query(
        `INSERT INTO app_users (
          id, email, password_hash, role, email_verified, email_verified_at, account_status
        ) VALUES ($1, $2, $3, 'EARNER', $4, $5, $6)`,
        [
          userId,
          email,
          passwordHash,
          isEmailVerified,
          isEmailVerified ? new Date().toISOString() : null,
          initialStatus,
        ]
      );

      await client.query(
        `INSERT INTO earner_profiles (
          id, user_id, full_name, email, phone, city, bio, social_links,
          referral_code, status, accepted_policies
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, TRUE)`,
        [
          profileId,
          userId,
          data.fullName,
          email,
          data.phone,
          data.city,
          data.bio || "",
          JSON.stringify(data.socialLinks || {}),
          referralCode,
          initialStatus,
        ]
      );
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("EMAIL_EXISTS:")) {
      const existingRole = err.message.split(":")[1] || "account";
      return NextResponse.json(
        {
          error: `This email is already registered as a ${existingRole}. Each role requires a separate email address (no dual-role accounts).`,
        },
        { status: 409 }
      );
    }
    console.error("Earner registration error:", err);
    return NextResponse.json(
      { error: "Unable to create earner account. Please try again." },
      { status: 500 }
    );
  }

  await setSessionCookie({ userId, email, role: "EARNER" });
  void sendEarnerWelcomeEmail({
    userId,
    email,
    fullName: data.fullName,
    referralCode,
    status: initialStatus,
  });

  return NextResponse.json(
    {
      ok: true,
      user: { id: userId, email, role: "EARNER" },
      profile: {
        id: profileId,
        fullName: data.fullName,
        email,
        phone: data.phone,
        city: data.city,
        referralCode,
        status: initialStatus,
      },
    },
    { status: 201 }
  );
}

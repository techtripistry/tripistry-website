import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildBrandedEmailHtml, sendAppEmail } from "@/lib/mail";
import {
  HOST_OTP_COOKIE,
  HOST_VERIFIED_COOKIE,
  MAX_OTP_ATTEMPTS,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS,
  type OtpChallengePayload,
  cookieOptions,
  generateSixDigitOtp,
  hashOtp,
  normalizeEmail,
  sealToken,
  unsealToken,
} from "@/lib/otp";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";

const sendSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.otpSend);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email address." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const store = await cookies();
  const now = Date.now();

  const existing = unsealToken<OtpChallengePayload>(
    store.get(HOST_OTP_COOKIE)?.value
  );
  if (
    existing &&
    existing.email === email &&
    now < existing.issuedAt + RESEND_COOLDOWN_MS
  ) {
    const waitSeconds = Math.ceil(
      (existing.issuedAt + RESEND_COOLDOWN_MS - now) / 1000
    );
    return NextResponse.json(
      {
        error: `Please wait ${waitSeconds}s before requesting another OTP.`,
        resendAvailableAt: existing.issuedAt + RESEND_COOLDOWN_MS,
      },
      { status: 429 }
    );
  }

  const otp = generateSixDigitOtp();
  const exp = now + OTP_TTL_MS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const otpHash = hashOtp(email, otp, exp, nonce);

  const challenge: OtpChallengePayload = {
    email,
    exp,
    issuedAt: now,
    nonce,
    otpHash,
    attemptsLeft: MAX_OTP_ATTEMPTS,
  };

  try {
    await sendAppEmail({
      to: email,
      subject: `${otp} is your Tripistry Host Verification Code`,
      text: [
        "Hello,",
        "",
        `Your Tripistry Become a Host verification code is: ${otp}`,
        "This code expires in 5 minutes.",
        "",
        "If you did not request this verification, you can safely ignore this email.",
        "— Tripistry Goa · help@tripistry.in | info@tripistry.in",
      ].join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Tripistry Earners Club",
        title: "Verify Your Host Email",
        bodyHtml: `
          <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #666666;">
            Enter the one-time password below on Tripistry to verify <strong>${email}</strong> and unlock your host registration:
          </p>
          <div style="background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 10px; padding: 18px; text-align: center; margin-bottom: 18px;">
            <span style="font-size: 32px; font-weight: 700; letter-spacing: 0.28em; color: #056CB9;">
              ${otp}
            </span>
          </div>
          <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #666666;">
            This OTP expires in <strong>5 minutes</strong>. Never share this code with anyone. If you did not initiate this request, you may ignore this message.
          </p>
        `,
      }),
    });
  } catch (err) {
    console.error("Host OTP email send error:", err);
    return NextResponse.json(
      { error: "Unable to send OTP email right now. Please try again shortly." },
      { status: 500 }
    );
  }

  const response = NextResponse.json({
    ok: true,
    email,
    expiresAt: exp,
    resendAvailableAt: now + RESEND_COOLDOWN_MS,
    ttlSeconds: Math.floor(OTP_TTL_MS / 1000),
  });

  response.cookies.set(
    HOST_OTP_COOKIE,
    sealToken(challenge),
    cookieOptions(Math.ceil(OTP_TTL_MS / 1000))
  );
  response.cookies.set(HOST_VERIFIED_COOKIE, "", cookieOptions(0));
  return response;
}

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  HOST_OTP_COOKIE,
  HOST_VERIFIED_COOKIE,
  OTP_TTL_MS,
  VERIFIED_TTL_MS,
  type OtpChallengePayload,
  type VerifiedEmailPayload,
  cookieOptions,
  hashOtp,
  normalizeEmail,
  sealToken,
  timingSafeEqualStr,
  unsealToken,
} from "@/lib/otp";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";

const verifySchema = z.object({
  email: z.string().email("Invalid email address."),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter the 6-digit OTP."),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.otpVerify);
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

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid OTP input." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const otp = parsed.data.otp;
  const store = await cookies();
  const challenge = unsealToken<OtpChallengePayload>(
    store.get(HOST_OTP_COOKIE)?.value
  );

  if (!challenge || challenge.email !== email) {
    return NextResponse.json(
      {
        error:
          "No active OTP found for this email. Please send a new verification code.",
      },
      { status: 400 }
    );
  }

  const now = Date.now();
  if (now > challenge.exp) {
    const expiredRes = NextResponse.json(
      { error: "This OTP has expired. Please click Resend OTP or Reset." },
      { status: 400 }
    );
    expiredRes.cookies.set(HOST_OTP_COOKIE, "", cookieOptions(0));
    return expiredRes;
  }

  if (challenge.attemptsLeft <= 0) {
    return NextResponse.json(
      {
        error:
          "Maximum verification attempts reached. Please Resend OTP or Reset.",
      },
      { status: 429 }
    );
  }

  const candidateHash = hashOtp(email, otp, challenge.exp, challenge.nonce);
  const isValid = timingSafeEqualStr(candidateHash, challenge.otpHash);

  if (!isValid) {
    const remaining = challenge.attemptsLeft - 1;
    const updatedChallenge: OtpChallengePayload = {
      ...challenge,
      attemptsLeft: remaining,
    };
    const remainingSeconds = Math.max(
      1,
      Math.ceil((challenge.exp - now) / 1000)
    );
    const failRes = NextResponse.json(
      {
        error:
          remaining > 0
            ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
            : "Incorrect OTP. Maximum attempts reached—please Resend OTP or Reset.",
        attemptsLeft: remaining,
      },
      { status: 400 }
    );
    failRes.cookies.set(
      HOST_OTP_COOKIE,
      remaining > 0 ? sealToken(updatedChallenge) : "",
      cookieOptions(
        remaining > 0 ? Math.min(remainingSeconds, Math.ceil(OTP_TTL_MS / 1000)) : 0
      )
    );
    return failRes;
  }

  const verifiedPayload: VerifiedEmailPayload = {
    email,
    verifiedAt: now,
    exp: now + VERIFIED_TTL_MS,
  };

  const successRes = NextResponse.json({
    verified: true,
    email,
    verifiedAt: now,
  });

  successRes.cookies.set(HOST_OTP_COOKIE, "", cookieOptions(0));
  successRes.cookies.set(
    HOST_VERIFIED_COOKIE,
    sealToken(verifiedPayload),
    cookieOptions(Math.ceil(VERIFIED_TTL_MS / 1000))
  );

  return successRes;
}

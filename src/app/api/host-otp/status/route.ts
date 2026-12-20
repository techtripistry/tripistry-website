import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  HOST_OTP_COOKIE,
  HOST_VERIFIED_COOKIE,
  RESEND_COOLDOWN_MS,
  type OtpChallengePayload,
  type VerifiedEmailPayload,
  unsealToken,
} from "@/lib/otp";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await cookies();
  const now = Date.now();

  const verified = unsealToken<VerifiedEmailPayload>(
    store.get(HOST_VERIFIED_COOKIE)?.value
  );
  if (verified && verified.exp > now) {
    return NextResponse.json({
      verified: true,
      email: verified.email,
      verifiedAt: verified.verifiedAt,
    });
  }

  const pending = unsealToken<OtpChallengePayload>(
    store.get(HOST_OTP_COOKIE)?.value
  );
  if (pending && pending.exp > now) {
    return NextResponse.json({
      verified: false,
      pending: true,
      email: pending.email,
      expiresAt: pending.exp,
      resendAvailableAt: pending.issuedAt + RESEND_COOLDOWN_MS,
      attemptsLeft: pending.attemptsLeft,
    });
  }

  return NextResponse.json({ verified: false, pending: false });
}

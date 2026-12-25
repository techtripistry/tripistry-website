import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureHostSchema } from "@/lib/host-db";
import { createRawToken } from "@/lib/host-auth";
import { sendHostVerificationLinkEmail } from "@/lib/host-emails";
import { normalizeEmail } from "@/lib/otp";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.otpSend);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email address." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const pool = await ensureHostSchema();

  const existingUser = await pool.query<{ id: string }>(
    "SELECT id FROM app_users WHERE email = $1 LIMIT 1",
    [email]
  );
  if (existingUser.rows[0]) {
    return NextResponse.json(
      {
        error:
          "A host account with this email already exists. Please sign in at Host Login or reset your password.",
      },
      { status: 409 }
    );
  }

  const { raw, hash } = createRawToken();
  const tokenId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await pool.query(
    `INSERT INTO auth_email_tokens (id, email, purpose, token_hash, expires_at)
     VALUES ($1, $2, 'host_verify', $3, $4)`,
    [tokenId, email, hash, expiresAt]
  );

  const sent = await sendHostVerificationLinkEmail({
    email,
    token: raw,
    tokenId,
  });

  if (!sent) {
    return NextResponse.json(
      { error: "Unable to send verification email right now. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    email,
    message: `Verification link sent to ${email}. Check your inbox and click the link to continue.`,
  });
}

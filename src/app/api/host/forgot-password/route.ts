import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureHostSchema } from "@/lib/host-db";
import { createRawToken } from "@/lib/host-auth";
import { sendPasswordResetEmail } from "@/lib/host-emails";
import { normalizeEmail } from "@/lib/otp";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.passwordReset);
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
      { error: parsed.error.issues[0]?.message || "Invalid email." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const pool = await ensureHostSchema();
  const userRes = await pool.query<{ id: string }>(
    "SELECT id FROM app_users WHERE email = $1 AND role IN ('customer', 'host') LIMIT 1",
    [email]
  );

  const user = userRes.rows[0];
  if (user) {
    const { raw, hash } = createRawToken();
    const tokenId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await pool.query(
      `INSERT INTO auth_email_tokens (id, email, user_id, purpose, token_hash, expires_at)
       VALUES ($1, $2, $3, 'password_reset', $4, $5)`,
      [tokenId, email, user.id, hash, expiresAt]
    );
    await sendPasswordResetEmail({ email, token: raw, tokenId });
  }

  return NextResponse.json({
    ok: true,
    message:
      "If an account exists for that email, a password reset link has been sent.",
  });
}

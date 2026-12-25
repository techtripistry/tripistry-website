import { NextResponse } from "next/server";
import { z } from "zod";
import { withHostTransaction } from "@/lib/host-db";
import { hashPassword, hashRawToken } from "@/lib/host-auth";
import { sendPasswordChangedEmail } from "@/lib/host-emails";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";

const schema = z
  .object({
    token: z.string().min(16, "Invalid reset token."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string().min(8, "Please confirm your password."),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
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
      { error: parsed.error.issues[0]?.message || "Invalid reset data." },
      { status: 400 }
    );
  }

  const tokenHash = hashRawToken(parsed.data.token.trim());
  const newHash = hashPassword(parsed.data.password);

  try {
    const result = await withHostTransaction(async (client) => {
      const res = await client.query<{
        id: string;
        user_id: string | null;
        email: string;
        expires_at: Date;
        used_at: Date | null;
      }>(
        `SELECT id, user_id, email, expires_at, used_at
         FROM auth_email_tokens
         WHERE token_hash = $1 AND purpose = 'password_reset'
         LIMIT 1`,
        [tokenHash]
      );

      const row = res.rows[0];
      if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
        throw new Error("INVALID_TOKEN");
      }
      if (!row.user_id) {
        throw new Error("INVALID_TOKEN");
      }

      await client.query(
        "UPDATE app_users SET password_hash = $1, updated_at = NOW() WHERE id = $2",
        [newHash, row.user_id]
      );
      await client.query(
        "UPDATE auth_email_tokens SET used_at = NOW() WHERE id = $1",
        [row.id]
      );

      return { userId: row.user_id, email: row.email };
    });

    await sendPasswordChangedEmail({
      userId: result.userId,
      email: result.email,
      changeStamp: String(Date.now()),
    });

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    if (err instanceof Error && err.message === "INVALID_TOKEN") {
      return NextResponse.json(
        { error: "This password reset link is invalid or expired." },
        { status: 400 }
      );
    }
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "Unable to update password." },
      { status: 500 }
    );
  }
}

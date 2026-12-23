import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureHostSchema } from "@/lib/host-db";
import { hashRawToken } from "@/lib/host-auth";
import {
  HOST_VERIFIED_COOKIE,
  VERIFIED_TTL_MS,
  type VerifiedEmailPayload,
  cookieOptions,
  sealToken,
} from "@/lib/otp";

const schema = z.object({
  token: z.string().min(16, "Invalid verification token."),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid or missing verification token." },
      { status: 400 }
    );
  }

  const tokenHash = hashRawToken(parsed.data.token.trim());
  const pool = await ensureHostSchema();

  const res = await pool.query<{
    id: string;
    email: string;
    expires_at: Date;
    used_at: Date | null;
  }>(
    `SELECT id, email, expires_at, used_at
     FROM auth_email_tokens
     WHERE token_hash = $1 AND purpose = 'host_verify'
     LIMIT 1`,
    [tokenHash]
  );

  const row = res.rows[0];
  if (!row) {
    return NextResponse.json(
      { error: "Verification link is invalid." },
      { status: 400 }
    );
  }
  if (row.used_at) {
    return NextResponse.json(
      { error: "This verification link has already been used." },
      { status: 400 }
    );
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: "Verification link expired. Please request a new one." },
      { status: 400 }
    );
  }

  await pool.query(
    "UPDATE auth_email_tokens SET used_at = NOW() WHERE id = $1",
    [row.id]
  );

  const now = Date.now();
  const verifiedPayload: VerifiedEmailPayload = {
    email: row.email,
    verifiedAt: now,
    exp: now + VERIFIED_TTL_MS,
  };
  const store = await cookies();
  store.set(
    HOST_VERIFIED_COOKIE,
    sealToken(verifiedPayload),
    cookieOptions(Math.floor(VERIFIED_TTL_MS / 1000))
  );

  return NextResponse.json({
    ok: true,
    verified: true,
    email: row.email,
    message: "Email verified! Please create your password and complete registration.",
  });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie, verifyPassword } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { normalizeEmail } from "@/lib/otp";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().email("Valid email address is required."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.authLogin);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid credentials." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const pool = await ensureHostSchema();

  const res = await pool.query<{
    id: string;
    email: string;
    password_hash: string;
    role: string;
    account_status: string;
  }>(
    `SELECT id, email, password_hash, role, account_status
     FROM app_users
     WHERE email = $1 AND role = 'EARNER'
     LIMIT 1`,
    [email]
  );

  const user = res.rows[0];
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  if (user.account_status === "suspended") {
    return NextResponse.json(
      { error: "Your earner account is suspended. Please contact help@tripistry.in." },
      { status: 403 }
    );
  }

  await setSessionCookie({ userId: user.id, email: user.email, role: "EARNER" });

  const profileRes = await pool.query<{
    id: string;
    full_name: string;
    referral_code: string;
    status: string;
    rejection_reason: string | null;
  }>(
    `SELECT id, full_name, referral_code, status, rejection_reason
     FROM earner_profiles WHERE user_id = $1 LIMIT 1`,
    [user.id]
  );
  const profile = profileRes.rows[0];

  return NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, role: "EARNER" },
    profile: profile
      ? {
          id: profile.id,
          fullName: profile.full_name,
          referralCode: profile.referral_code,
          status: profile.status,
          rejectionReason: profile.rejection_reason,
        }
      : null,
  });
}

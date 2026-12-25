import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureHostSchema } from "@/lib/host-db";
import { setSessionCookie, verifyPassword } from "@/lib/host-auth";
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
    email_verified: boolean;
    account_status: string;
  }>(
    `SELECT id, email, password_hash, role, email_verified, account_status
     FROM app_users
     WHERE email = $1 AND role = 'HOST'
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
      { error: "Your host account is suspended. Please contact help@tripistry.in." },
      { status: 403 }
    );
  }

  await setSessionCookie({ userId: user.id, email: user.email, role: "HOST" });

  return NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      role: "HOST",
      emailVerified: user.email_verified,
      accountStatus: user.account_status,
    },
  });
}

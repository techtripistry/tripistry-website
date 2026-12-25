import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureHostSchema } from "@/lib/host-db";
import { normalizeAppRole, setSessionCookie, verifyPassword } from "@/lib/host-auth";
import { normalizeEmail } from "@/lib/otp";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";

const schema = z.object({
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

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid credentials." },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const pool = await ensureHostSchema();

  const userRes = await pool.query<{
    id: string;
    email: string;
    password_hash: string;
    role: string;
    account_status: string;
  }>(
    `SELECT id, email, password_hash, role, account_status
     FROM app_users
     WHERE email = $1 AND role IN ('CUSTOMER', 'HOST', 'EARNER')
     LIMIT 1`,
    [email]
  );

  const user = userRes.rows[0];
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  if (user.account_status === "suspended") {
    return NextResponse.json(
      { error: "Your account has been suspended. Please contact help@tripistry.in." },
      { status: 403 }
    );
  }

  const normalizedRole = normalizeAppRole(user.role);
  await setSessionCookie({ userId: user.id, email: user.email, role: normalizedRole });

  let profile = {
    name: email.split("@")[0] || "Traveler",
    phone: "",
    city: "Goa",
  };

  if (normalizedRole === "HOST") {
    const hostRes = await pool.query<{
      full_name: string;
      phone: string;
      location: string;
    }>(
      "SELECT full_name, phone, location FROM host_profiles WHERE user_id = $1 LIMIT 1",
      [user.id]
    );
    if (hostRes.rows[0]) {
      profile = {
        name: hostRes.rows[0].full_name,
        phone: hostRes.rows[0].phone,
        city: hostRes.rows[0].location,
      };
    }
  } else {
    const custRes = await pool.query<{
      full_name: string;
      phone: string;
      city: string;
    }>(
      "SELECT full_name, phone, city FROM customer_profiles WHERE user_id = $1 LIMIT 1",
      [user.id]
    );
    if (custRes.rows[0]) {
      profile = {
        name: custRes.rows[0].full_name,
        phone: custRes.rows[0].phone,
        city: custRes.rows[0].city,
      };
    }
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      ...profile,
      signedIn: true,
    },
  });
}

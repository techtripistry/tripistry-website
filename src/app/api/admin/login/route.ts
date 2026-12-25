import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ensurePrimaryAdminProvisioned } from "@/lib/admin-bootstrap";
import { getPayloadClient } from "@/lib/cms/client";
import { ensureHostSchema } from "@/lib/host-db";
import { setSessionCookie, verifyPassword } from "@/lib/host-auth";
import { cookieOptions, normalizeEmail } from "@/lib/otp";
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

  await ensurePrimaryAdminProvisioned();

  const email = normalizeEmail(parsed.data.email);
  const pool = await ensureHostSchema();

  const appAdminRes = await pool.query<{
    id: string;
    email: string;
    password_hash: string;
    account_status: string;
  }>(
    `SELECT id, email, password_hash, account_status
     FROM app_users
     WHERE email = $1 AND role = 'ADMIN'
     LIMIT 1`,
    [email]
  );

  const appAdmin = appAdminRes.rows[0];
  let authenticated = false;
  let adminUserId = appAdmin?.id || "";
  let adminEmail = appAdmin?.email || email;

  if (appAdmin && appAdmin.account_status !== "suspended") {
    if (verifyPassword(parsed.data.password, appAdmin.password_hash)) {
      authenticated = true;
    }
  }

  // Also authenticate against Payload cms_users so a single login unlocks both Payload CMS (/admin) and Host Operations (/admin-portal)
  try {
    const payload = await getPayloadClient();
    const loginResult = await payload.login({
      collection: "cms-users",
      data: { email, password: parsed.data.password },
      overrideAccess: true,
    });
    const cmsUser = loginResult.user as
      | { id?: string; email?: string; role?: string }
      | undefined;

    if (cmsUser?.id && cmsUser.role === "super_admin") {
      if (!authenticated) {
        authenticated = true;
        adminUserId = String(cmsUser.id);
        adminEmail = String(cmsUser.email || email);
      }
      if (loginResult.token) {
        const store = await cookies();
        store.set("payload-token", loginResult.token, {
          ...cookieOptions(7 * 24 * 60 * 60),
        });
      }
    }
  } catch {
    // If Payload login fails when app_users already authenticated (e.g. password changed in app_users), keep app_users auth
  }

  if (!authenticated) {
    return NextResponse.json(
      { error: "Invalid Admin email or password." },
      { status: 401 }
    );
  }

  await setSessionCookie({
    userId: adminUserId,
    email: adminEmail,
    role: "ADMIN",
  });

  return NextResponse.json({
    ok: true,
    user: { id: adminUserId, email: adminEmail, role: "ADMIN" },
  });
}

import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { withHostTransaction } from "@/lib/host-db";
import { hashPassword, setSessionCookie } from "@/lib/host-auth";
import { sendCustomerWelcomeEmail } from "@/lib/host-emails";
import { normalizeEmail } from "@/lib/otp";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2, "Full name is required."),
  email: z.string().email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 10, {
      message: "Please enter a valid 10+ digit mobile number.",
    }),
  city: z.string().trim().min(2, "City is required.").default("Goa"),
  password: z.string().min(8, "Password must be at least 8 characters."),
  acceptedPolicies: z.literal(true, {
    error: "You must accept the Terms & Conditions and Privacy Policy.",
  }),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.authRegister);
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
      { error: parsed.error.issues[0]?.message || "Invalid registration data." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const email = normalizeEmail(data.email);
  const userId = crypto.randomUUID();
  const profileId = crypto.randomUUID();
  const passwordHash = hashPassword(data.password);

  try {
    await withHostTransaction(async (client) => {
      const existing = await client.query<{ id: string }>(
        "SELECT id FROM app_users WHERE email = $1 LIMIT 1",
        [email]
      );
      if (existing.rows[0]) {
        throw new Error("EMAIL_EXISTS");
      }

      await client.query(
        `INSERT INTO app_users (id, email, password_hash, role, email_verified, account_status)
         VALUES ($1, $2, $3, 'CUSTOMER', FALSE, 'active')`,
        [userId, email, passwordHash]
      );

      await client.query(
        `INSERT INTO customer_profiles (id, user_id, full_name, email, phone, city, accepted_policies)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE)`,
        [profileId, userId, data.name, email, data.phone, data.city]
      );
    });
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }
    console.error("Customer registration error:", err);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }

  await setSessionCookie({ userId, email, role: "CUSTOMER" });

  void sendCustomerWelcomeEmail({
    userId,
    name: data.name,
    email,
    city: data.city,
  });

  return NextResponse.json(
    {
      ok: true,
      user: {
        id: userId,
        name: data.name,
        email,
        phone: data.phone,
        city: data.city,
        role: "customer",
        signedIn: true,
      },
    },
    { status: 201 }
  );
}

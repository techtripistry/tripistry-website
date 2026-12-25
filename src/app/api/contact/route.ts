import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureHostSchema } from "@/lib/host-db";
import { sendContactInquiryEmails } from "@/lib/host-emails";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  email: z.string().email("Please enter a valid email address."),
  topic: z.string().trim().min(2, "Please select an inquiry topic."),
  message: z
    .string()
    .trim()
    .min(10, "Please enter a message (at least 10 characters)."),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.contactInquiry);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid inquiry data." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const pool = await ensureHostSchema();
  const inquiryId = crypto.randomUUID();

  await pool.query(
    `INSERT INTO contact_inquiries (id, name, email, topic, message)
     VALUES ($1, $2, $3, $4, $5)`,
    [inquiryId, data.name, data.email.trim().toLowerCase(), data.topic, data.message]
  );

  await sendContactInquiryEmails({
    inquiryId,
    name: data.name,
    email: data.email.trim().toLowerCase(),
    topic: data.topic,
    message: data.message,
  });

  return NextResponse.json(
    {
      ok: true,
      id: inquiryId,
      message: "Inquiry sent! Our Goa concierge team has received your message.",
    },
    { status: 201 }
  );
}

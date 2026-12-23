import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureHostSchema } from "@/lib/host-db";
import { requireApprovedHostSession, requireHostSession } from "@/lib/host-auth";

const createSchema = z.object({
  listingId: z.string().uuid("Valid listing ID is required."),
  blockedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD."),
  reason: z.string().trim().max(160).optional(),
});

export async function GET() {
  const session = await requireHostSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    listing_id: string;
    listing_title: string;
    blocked_date: string;
    reason: string | null;
  }>(
    `SELECT b.id, b.listing_id, l.title AS listing_title,
            b.blocked_date::text, b.reason
     FROM host_listing_blackouts b
     JOIN host_listings l ON l.id = b.listing_id
     WHERE b.host_user_id = $1
     ORDER BY b.blocked_date ASC`,
    [session.userId]
  );

  return NextResponse.json({
    blackouts: res.rows.map((r) => ({
      id: r.id,
      listingId: r.listing_id,
      listingTitle: r.listing_title,
      blockedDate: r.blocked_date,
      reason: r.reason || "",
    })),
  });
}

export async function POST(request: Request) {
  const gate = await requireApprovedHostSession();
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { session } = gate;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid blackout date." },
      { status: 400 }
    );
  }

  const pool = await ensureHostSchema();
  const owned = await pool.query<{ id: string }>(
    "SELECT id FROM host_listings WHERE id = $1 AND host_user_id = $2 LIMIT 1",
    [parsed.data.listingId, session.userId]
  );
  if (!owned.rows[0]) {
    return NextResponse.json(
      { error: "Listing not found or access denied." },
      { status: 404 }
    );
  }

  const id = crypto.randomUUID();
  await pool.query(
    `INSERT INTO host_listing_blackouts (id, listing_id, host_user_id, blocked_date, reason)
     VALUES ($1, $2, $3, $4::date, $5)
     ON CONFLICT (listing_id, blocked_date)
     DO UPDATE SET reason = EXCLUDED.reason`,
    [
      id,
      parsed.data.listingId,
      session.userId,
      parsed.data.blockedDate,
      parsed.data.reason || "Blocked by host",
    ]
  );

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await requireHostSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Blackout ID required." }, { status: 400 });
  }

  const pool = await ensureHostSchema();
  await pool.query(
    "DELETE FROM host_listing_blackouts WHERE id = $1 AND host_user_id = $2",
    [id, session.userId]
  );

  return NextResponse.json({ ok: true });
}

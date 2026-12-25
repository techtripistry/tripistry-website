import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

const schema = z.object({
  status: z.enum(["verified", "rejected", "pending"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payout status." }, { status: 400 });
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{ id: string }>(
    `UPDATE host_payout_accounts
     SET verification_status = $1, updated_at = NOW()
     WHERE host_user_id::text = $2 OR id::text = $2
     RETURNING id`,
    [parsed.data.status, id]
  );

  if (!res.rows[0]) {
    return NextResponse.json(
      { error: "Host payout account not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, verificationStatus: parsed.data.status });
}

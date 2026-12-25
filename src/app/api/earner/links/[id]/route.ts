import { NextResponse } from "next/server";
import { z } from "zod";
import { requireEarnerSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

const patchSchema = z.object({
  isActive: z.boolean().optional(),
  defaultSource: z.string().trim().max(32).nullable().optional(),
  campaignTag: z.string().trim().max(64).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireEarnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const d = parsed.data;
  const pool = await ensureHostSchema();
  const res = await pool.query(
    `UPDATE affiliate_links
     SET is_active = COALESCE($1, is_active),
         default_source = CASE WHEN $2::boolean THEN $3 ELSE default_source END,
         campaign_tag = CASE WHEN $4::boolean THEN $5 ELSE campaign_tag END,
         updated_at = NOW()
     WHERE id = $6 AND earner_user_id = $7
     RETURNING id`,
    [
      d.isActive ?? null,
      d.defaultSource !== undefined,
      d.defaultSource?.toLowerCase() ?? null,
      d.campaignTag !== undefined,
      d.campaignTag ?? null,
      id,
      session.userId,
    ]
  );

  if (!res.rows[0]) {
    return NextResponse.json({ error: "Affiliate link not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

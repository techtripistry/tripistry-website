import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/host-auth";
import { withHostTransaction } from "@/lib/host-db";
import { sendPayoutRequestDecisionEmail } from "@/lib/host-emails";

const decisionSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  note: z.string().trim().max(300).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid decision." },
      { status: 400 }
    );
  }

  const d = parsed.data;

  try {
    const info = await withHostTransaction(async (client) => {
      const reqRes = await client.query<{
        id: string;
        request_code: string;
        recipient_role: "HOST" | "EARNER";
        recipient_user_id: string;
        gross_requested_amount: number;
        status: string;
      }>(
        "SELECT id, request_code, recipient_role, recipient_user_id, gross_requested_amount, status FROM payout_requests WHERE id = $1 FOR UPDATE",
        [id]
      );
      const row = reqRes.rows[0];
      if (!row) throw new Error("NOT_FOUND");
      if (row.status !== "pending") throw new Error("INVALID_STATE");

      await client.query(
        `UPDATE payout_requests
         SET status = $1,
             admin_note = CASE WHEN $1 = 'approved' THEN $2 ELSE admin_note END,
             rejection_reason = CASE WHEN $1 = 'rejected' THEN $2 ELSE rejection_reason END,
             reviewed_by_email = $3,
             reviewed_at = NOW(),
             updated_at = NOW()
         WHERE id = $4`,
        [d.status, d.note || null, session.email, row.id]
      );

      const profileRes =
        row.recipient_role === "EARNER"
          ? await client.query<{ full_name: string; email: string }>(
              "SELECT full_name, email FROM earner_profiles WHERE user_id = $1 LIMIT 1",
              [row.recipient_user_id]
            )
          : await client.query<{ full_name: string; email: string }>(
              "SELECT full_name, email FROM host_profiles WHERE user_id = $1 LIMIT 1",
              [row.recipient_user_id]
            );

      return { row, profile: profileRes.rows[0] };
    });

    if (info.profile) {
      void sendPayoutRequestDecisionEmail({
        requestId: info.row.id,
        requestCode: info.row.request_code,
        recipientUserId: info.row.recipient_user_id,
        recipientRole: info.row.recipient_role,
        recipientName: info.profile.full_name,
        recipientEmail: info.profile.email,
        decision: d.status,
        grossRequestedAmount: info.row.gross_requested_amount,
        note: d.note,
      });
    }

    return NextResponse.json({ ok: true, status: d.status });
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "NOT_FOUND") {
      return NextResponse.json({ error: "Payout request not found." }, { status: 404 });
    }
    if (code === "INVALID_STATE") {
      return NextResponse.json(
        { error: "Only pending payout requests can be approved or rejected." },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Unable to update payout request." }, { status: 500 });
  }
}

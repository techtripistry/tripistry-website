import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/host-auth";
import { withHostTransaction } from "@/lib/host-db";
import { sendEarnerApplicationDecisionEmail } from "@/lib/host-emails";

const statusSchema = z
  .object({
    status: z.enum(["approved", "rejected", "suspended"]),
    rejectionReason: z.string().trim().max(300).optional(),
  })
  .refine(
    (d) =>
      d.status !== "rejected" ||
      (d.rejectionReason && d.rejectionReason.length >= 5),
    {
      path: ["rejectionReason"],
      message: "Please provide a rejection reason (at least 5 characters).",
    }
  );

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

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid status update." },
      { status: 400 }
    );
  }

  const nextStatus = parsed.data.status;
  const accountStatus = nextStatus === "approved" ? "approved" : "suspended";
  const reason =
    nextStatus === "approved"
      ? null
      : parsed.data.rejectionReason || `Updated to ${nextStatus} by Admin.`;

  try {
    const updated = await withHostTransaction(async (client) => {
      const res = await client.query<{
        id: string;
        user_id: string;
        full_name: string;
        email: string;
        referral_code: string;
      }>(
        "SELECT id, user_id, full_name, email, referral_code FROM earner_profiles WHERE id = $1 LIMIT 1",
        [id]
      );
      const row = res.rows[0];
      if (!row) throw new Error("NOT_FOUND");

      await client.query(
        `UPDATE earner_profiles
         SET status = $1,
             rejection_reason = $2,
             reviewed_by_email = $3,
             reviewed_at = NOW(),
             updated_at = NOW()
         WHERE id = $4`,
        [nextStatus, reason, session.email, row.id]
      );
      await client.query(
        "UPDATE app_users SET account_status = $1, updated_at = NOW() WHERE id = $2",
        [accountStatus, row.user_id]
      );
      return row;
    });

    void sendEarnerApplicationDecisionEmail({
      userId: updated.user_id,
      email: updated.email,
      fullName: updated.full_name,
      referralCode: updated.referral_code,
      decision: nextStatus,
      reason: reason || undefined,
      decisionKey: String(Date.now()),
    });

    return NextResponse.json({ ok: true, status: nextStatus, rejectionReason: reason });
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Earner profile not found." }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Unable to update earner status." },
      { status: 500 }
    );
  }
}

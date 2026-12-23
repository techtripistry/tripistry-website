import { NextResponse } from "next/server";
import { z } from "zod";
import { withHostTransaction } from "@/lib/host-db";
import { requireAdminSession } from "@/lib/host-auth";
import { sendHostAccountStatusEmail } from "@/lib/host-emails";

const schema = z
  .object({
    status: z.enum(["approved", "rejected", "suspended", "pending_review"]),
    rejectionReason: z.string().trim().optional(),
  })
  .refine(
    (data) =>
      data.status !== "rejected" ||
      (data.rejectionReason && data.rejectionReason.length >= 5),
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
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid status." },
      { status: 400 }
    );
  }

  const nextStatus = parsed.data.status;
  const profileStatus =
    nextStatus === "suspended" || nextStatus === "rejected"
      ? "rejected"
      : nextStatus;
  const accountStatus =
    nextStatus === "rejected" ? "suspended" : nextStatus;
  const rejectionReason =
    profileStatus === "rejected" ? parsed.data.rejectionReason || "Rejected by Admin." : null;

  try {
    const updated = await withHostTransaction(async (client) => {
      const res = await client.query<{
        id: string;
        user_id: string;
        full_name: string;
        email: string;
      }>(
        "SELECT id, user_id, full_name, email FROM host_profiles WHERE id = $1 LIMIT 1",
        [id]
      );
      const row = res.rows[0];
      if (!row) throw new Error("NOT_FOUND");

      await client.query(
        `UPDATE host_profiles
         SET status = $1,
             rejection_reason = $2,
             reviewed_by_email = $3,
             reviewed_at = NOW(),
             updated_at = NOW()
         WHERE id = $4`,
        [profileStatus, rejectionReason, session.email, row.id]
      );
      await client.query(
        "UPDATE app_users SET account_status = $1, updated_at = NOW() WHERE id = $2",
        [accountStatus, row.user_id]
      );
      return row;
    });

    await sendHostAccountStatusEmail({
      userId: updated.user_id,
      hostEmail: updated.email,
      hostName: updated.full_name,
      status: accountStatus as "approved" | "suspended" | "pending_review",
      stamp: String(Date.now()),
    });

    return NextResponse.json({
      ok: true,
      status: profileStatus,
      rejectionReason,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Host profile not found." }, { status: 404 });
    }
    console.error("Host account status update error:", err);
    return NextResponse.json(
      { error: "Unable to update host account status." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { scheduleCommissionEligibilityOnCompletion } from "@/lib/commissions";
import { getSessionUser } from "@/lib/host-auth";
import { withHostTransaction } from "@/lib/host-db";
import type { CartItem } from "@/types";

const statusSchema = z.object({
  status: z.enum(["Checked In", "Completed"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || (session.role !== "HOST" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    return NextResponse.json({ error: "Invalid booking status." }, { status: 400 });
  }

  const nextStatus = parsed.data.status;

  try {
    await withHostTransaction(async (client) => {
      const bkRes = await client.query<{
        id: string;
        status: string;
        payment_status: string;
        items: CartItem[];
      }>(
        "SELECT id, status, payment_status, items FROM customer_bookings WHERE id = $1 LIMIT 1",
        [id]
      );
      const bk = bkRes.rows[0];
      if (!bk) throw new Error("NOT_FOUND");
      if (bk.payment_status !== "paid" || bk.status === "Cancelled") {
        throw new Error("INVALID_STATE");
      }

      if (session.role === "HOST") {
        const slugs = (Array.isArray(bk.items) ? bk.items : []).map((i) => i.slug);
        const owns = await client.query(
          `SELECT 1 FROM host_listings
           WHERE host_user_id = $1 AND slug = ANY($2::text[])
           LIMIT 1`,
          [session.userId, slugs]
        );
        if ((owns.rowCount ?? 0) === 0) throw new Error("FORBIDDEN");
      }

      if (nextStatus === "Checked In") {
        await client.query(
          `UPDATE customer_bookings
           SET status = 'Checked In', checked_in_at = COALESCE(checked_in_at, NOW())
           WHERE id = $1`,
          [bk.id]
        );
      } else {
        const completedAt = new Date();
        await client.query(
          `UPDATE customer_bookings
           SET status = 'Completed',
               completed_at = COALESCE(completed_at, $2)
           WHERE id = $1`,
          [bk.id, completedAt.toISOString()]
        );
        await scheduleCommissionEligibilityOnCompletion(client, bk.id, completedAt);
      }
    });

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "NOT_FOUND") {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }
    if (code === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (code === "INVALID_STATE") {
      return NextResponse.json(
        { error: "Only paid, non-cancelled bookings can be updated." },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Unable to update booking status." }, { status: 500 });
  }
}

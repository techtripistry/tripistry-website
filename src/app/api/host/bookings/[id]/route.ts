import { NextResponse } from "next/server";
import { z } from "zod";
import {
  adjustCommissionsForRefundOrCancellation,
  scheduleCommissionEligibilityOnCompletion,
} from "@/lib/commissions";
import { getSessionUser } from "@/lib/host-auth";
import { ensureHostSchema, withHostTransaction } from "@/lib/host-db";
import { sendBookingStatusUpdateNotification } from "@/lib/host-emails";
import type { CartItem } from "@/types";

const statusSchema = z.object({
  status: z.enum(["Confirmed", "Upcoming", "Checked In", "Completed", "Cancelled"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || (session.role !== "HOST" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const { id } = await context.params;
  const pool = await ensureHostSchema();

  const bkRes = await pool.query<{
    id: string;
    user_id: string | null;
    reference_code: string;
    customer_name: string;
    customer_email: string;
    items: CartItem[];
  }>(
    `SELECT id, user_id, reference_code, customer_name, customer_email, items
     FROM customer_bookings
     WHERE id = $1
     LIMIT 1`,
    [id]
  );

  const bk = bkRes.rows[0];
  if (!bk) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (session.role === "HOST") {
    const hostListings = await pool.query<{ slug: string }>(
      "SELECT slug FROM host_listings WHERE host_user_id = $1",
      [session.userId]
    );
    const slugSet = new Set(hostListings.rows.map((r) => r.slug));
    const items = Array.isArray(bk.items) ? bk.items : [];
    if (!items.some((item) => slugSet.has(item.slug))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  await withHostTransaction(async (client) => {
    if (parsed.data.status === "Checked In") {
      await client.query(
        `UPDATE customer_bookings
         SET status = 'Checked In', checked_in_at = COALESCE(checked_in_at, NOW())
         WHERE id = $1`,
        [bk.id]
      );
    } else if (parsed.data.status === "Completed") {
      const completedAt = new Date();
      await client.query(
        `UPDATE customer_bookings
         SET status = 'Completed', completed_at = COALESCE(completed_at, $2)
         WHERE id = $1`,
        [bk.id, completedAt.toISOString()]
      );
      await scheduleCommissionEligibilityOnCompletion(client, bk.id, completedAt);
    } else if (parsed.data.status === "Cancelled") {
      await client.query(
        `UPDATE customer_bookings
         SET status = 'Cancelled', cancelled_at = COALESCE(cancelled_at, NOW())
         WHERE id = $1`,
        [bk.id]
      );
      await adjustCommissionsForRefundOrCancellation(
        client,
        bk.id,
        0,
        true,
        `Marked Cancelled by ${session.role}`
      );
    } else {
      await client.query("UPDATE customer_bookings SET status = $1 WHERE id = $2", [
        parsed.data.status,
        bk.id,
      ]);
    }
  });

  void sendBookingStatusUpdateNotification({
    bookingId: bk.id,
    userId: bk.user_id,
    referenceCode: bk.reference_code,
    customerName: bk.customer_name,
    customerEmail: bk.customer_email,
    newStatus: parsed.data.status,
  });

  return NextResponse.json({ ok: true, status: parsed.data.status });
}

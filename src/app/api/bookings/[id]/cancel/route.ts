import { NextResponse } from "next/server";
import { z } from "zod";
import { adjustCommissionsForRefundOrCancellation } from "@/lib/commissions";
import { getSessionUser } from "@/lib/host-auth";
import { ensureHostSchema, withHostTransaction } from "@/lib/host-db";
import {
  sendBookingCancelledNotification,
  sendHostBookingCancelledEmail,
} from "@/lib/host-emails";
import { PaymentService } from "@/lib/payments/service";
import type { CartItem } from "@/types";

const cancelSchema = z
  .object({
    reason: z.string().trim().min(3, "Please select a cancellation reason.").max(120),
    notes: z.string().trim().max(500).optional(),
  })
  .refine(
    (v) => v.reason !== "Other" || (v.notes && v.notes.trim().length >= 5),
    {
      message: "Please provide details for selecting 'Other' (at least 5 characters).",
      path: ["notes"],
    }
  );

function calculateRefundEligibility(params: {
  totalInr: number;
  paymentStatus: string;
  items: CartItem[];
}): { refundPercent: number; refundEligibleInr: number } {
  if (params.paymentStatus !== "paid" || params.totalInr <= 0) {
    return { refundPercent: 0, refundEligibleInr: 0 };
  }

  const timestamps = params.items
    .map((item) => item.checkIn || item.date)
    .filter((d): d is string => Boolean(d))
    .map((d) => new Date(d).getTime())
    .filter((t) => Number.isFinite(t));

  if (timestamps.length === 0) {
    return { refundPercent: 100, refundEligibleInr: params.totalInr };
  }

  const earliest = Math.min(...timestamps);
  const hoursUntilStart = (earliest - Date.now()) / (1000 * 60 * 60);

  if (hoursUntilStart >= 48) {
    return { refundPercent: 100, refundEligibleInr: params.totalInr };
  }
  if (hoursUntilStart >= 24) {
    return {
      refundPercent: 50,
      refundEligibleInr: Math.round(params.totalInr * 0.5),
    };
  }
  return { refundPercent: 0, refundEligibleInr: 0 };
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = cancelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Please provide a valid cancellation reason.",
      },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const pool = await ensureHostSchema();

  const bkRes = await pool.query<{
    id: string;
    user_id: string | null;
    reference_code: string;
    status: string;
    payment_status: string;
    customer_name: string;
    customer_email: string;
    items: CartItem[];
    total: number;
  }>(
    `SELECT id, user_id, reference_code, status, payment_status,
            customer_name, customer_email, items, total
     FROM customer_bookings
     WHERE id = $1
     LIMIT 1`,
    [id]
  );

  const bk = bkRes.rows[0];
  if (!bk || (session.role !== "ADMIN" && bk.user_id !== session.userId)) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (bk.status === "Completed" || bk.status === "Cancelled") {
    return NextResponse.json(
      { error: `Booking is already ${bk.status} and cannot be cancelled.` },
      { status: 400 }
    );
  }

  const items = Array.isArray(bk.items) ? bk.items : [];
  const { refundPercent, refundEligibleInr } = calculateRefundEligibility({
    totalInr: bk.total,
    paymentStatus: bk.payment_status,
    items,
  });

  const reasonLabel = parsed.data.reason;
  const reasonNotes = parsed.data.notes?.trim() || null;

  await withHostTransaction(async (client) => {
    await client.query(
      `UPDATE customer_bookings
       SET status = 'Cancelled',
           cancellation_reason = $1,
           cancellation_notes = $2,
           cancelled_by = $3,
           cancelled_at = NOW(),
           refund_eligible_amount = $4
       WHERE id = $5`,
      [
        reasonLabel,
        reasonNotes,
        session.role === "ADMIN" ? "admin" : "customer",
        refundEligibleInr,
        bk.id,
      ]
    );
    await adjustCommissionsForRefundOrCancellation(
      client,
      bk.id,
      0,
      true,
      `Booking cancelled: ${reasonLabel}`
    );
  });

  let autoRefundInitiated = false;
  let refundId: string | undefined;
  if (bk.payment_status === "paid" && refundEligibleInr > 0) {
    try {
      const rf = await PaymentService.processRefundForBooking({
        bookingId: bk.id,
        amountPaise: refundEligibleInr * 100,
        reason: `Customer cancellation (${refundPercent}%): ${reasonLabel}`,
        initiatedByEmail: session.email,
      });
      autoRefundInitiated = true;
      refundId = rf.providerRefundId;
    } catch (err) {
      console.error(
        `[Tripistry Auto-Refund Fallback] Booking ${bk.reference_code} queued for Admin refund:`,
        err
      );
    }
  }

  void sendBookingCancelledNotification({
    bookingId: bk.id,
    userId: bk.user_id,
    referenceCode: bk.reference_code,
    customerName: bk.customer_name,
    customerEmail: bk.customer_email,
    wasPaid: bk.payment_status === "paid",
    cancellationReason: reasonLabel,
    cancellationNotes: reasonNotes || undefined,
    refundEligibleInr,
    autoRefundInitiated,
  });

  const slugs = items.map((i) => i.slug);
  if (slugs.length > 0) {
    const hostRows = await pool.query<{
      slug: string;
      title: string;
      host_name: string;
      host_email: string;
    }>(
      `SELECT l.slug, l.title, p.full_name AS host_name, p.email AS host_email
       FROM host_listings l
       JOIN host_profiles p ON p.id = l.host_profile_id
       WHERE l.slug = ANY($1::text[]) AND l.owner_type = 'external'`,
      [slugs]
    );
    void Promise.all(
      hostRows.rows.map((h) =>
        sendHostBookingCancelledEmail({
          bookingId: bk.id,
          hostEmail: h.host_email,
          hostName: h.host_name,
          referenceCode: bk.reference_code,
          listingTitle: h.title,
          customerName: bk.customer_name,
          cancellationReason: reasonNotes
            ? `${reasonLabel} (${reasonNotes})`
            : reasonLabel,
        })
      )
    );
  }

  return NextResponse.json({
    ok: true,
    status: "Cancelled",
    cancellationReason: reasonLabel,
    refundEligibleInr,
    autoRefundInitiated,
    refundId,
  });
}

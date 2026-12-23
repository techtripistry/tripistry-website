import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { buildBookingInvoicePdf } from "@/lib/pdf-invoice";
import type { CartItem } from "@/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const pool = await ensureHostSchema();

  const bkRes = await pool.query<{
    id: string;
    user_id: string | null;
    reference_code: string;
    created_at: Date;
    status: string;
    payment_status: string;
    payment_provider: string | null;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    items: CartItem[];
    subtotal: number;
    service_fee: number;
    tax_amount: number;
    discount_amount: number;
    total: number;
    cancellation_reason: string | null;
    cancelled_at: Date | null;
  }>(
    `SELECT id, user_id, reference_code, created_at, status, payment_status,
            payment_provider, customer_name, customer_email, customer_phone,
            items, subtotal, service_fee, tax_amount, discount_amount, total,
            cancellation_reason, cancelled_at
     FROM customer_bookings
     WHERE id = $1
     LIMIT 1`,
    [id]
  );

  const bk = bkRes.rows[0];
  if (!bk) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }
  if (session.role !== "ADMIN" && bk.user_id !== session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const txRes = await pool.query<{
    id: string;
    provider: string;
    mode: string;
    provider_order_id: string | null;
    provider_payment_id: string | null;
    amount_paise: number;
    currency: string;
    status: string;
    error_message: string | null;
    updated_at: Date;
  }>(
    `SELECT id, provider, mode, provider_order_id, provider_payment_id,
            amount_paise, currency, status, error_message, updated_at
     FROM payment_transactions
     WHERE booking_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [bk.id]
  );

  const tx = txRes.rows[0]
    ? {
        id: txRes.rows[0].id,
        provider: txRes.rows[0].provider,
        mode: txRes.rows[0].mode,
        providerOrderId: txRes.rows[0].provider_order_id || undefined,
        providerPaymentId: txRes.rows[0].provider_payment_id || undefined,
        amountPaise: txRes.rows[0].amount_paise,
        currency: txRes.rows[0].currency,
        status: txRes.rows[0].status,
        errorMessage: txRes.rows[0].error_message || undefined,
        updatedAt: txRes.rows[0].updated_at.toISOString(),
      }
    : null;

  const refundsRes = tx
    ? await pool.query<{
        id: string;
        provider_refund_id: string | null;
        amount_paise: number;
        reason: string | null;
        status: string;
        created_at: Date;
      }>(
        `SELECT id, provider_refund_id, amount_paise, reason, status, created_at
         FROM payment_refunds
         WHERE transaction_id = $1
         ORDER BY created_at DESC`,
        [tx.id]
      )
    : { rows: [] };

  const pdfBytes = await buildBookingInvoicePdf({
    referenceCode: bk.reference_code,
    createdAt: bk.created_at,
    status: bk.status,
    paymentStatus: bk.payment_status,
    paymentProvider: bk.payment_provider,
    customerName: bk.customer_name,
    customerEmail: bk.customer_email,
    customerPhone: bk.customer_phone,
    items: Array.isArray(bk.items) ? bk.items : [],
    subtotal: bk.subtotal,
    serviceFee: bk.service_fee,
    taxAmount: bk.tax_amount || 0,
    discountAmount: bk.discount_amount || 0,
    total: bk.total,
    cancellationReason: bk.cancellation_reason,
    cancelledAt: bk.cancelled_at,
    transaction: tx,
    refunds: refundsRes.rows.map((r) => ({
      id: r.id,
      providerRefundId: r.provider_refund_id || undefined,
      amountPaise: r.amount_paise,
      reason: r.reason || undefined,
      status: r.status,
      createdAt: r.created_at.toISOString(),
    })),
  });

  const safeFilename = `Tripistry-Invoice-${bk.reference_code.replace(/[^a-zA-Z0-9_-]/g, "")}.pdf`;
  return new Response(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "Cache-Control": "no-store",
    },
  });
}

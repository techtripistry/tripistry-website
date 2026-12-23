import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { getPaymentAdapter } from "@/lib/payments/registry";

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
  const res = await pool.query<{
    id: string;
    booking_id: string;
    user_id: string | null;
    provider: string;
    mode: string;
    provider_order_id: string | null;
    provider_payment_id: string | null;
    amount_paise: number;
    currency: string;
    status: string;
  }>(
    `SELECT t.id, t.booking_id, b.user_id, t.provider, t.mode,
            t.provider_order_id, t.provider_payment_id, t.amount_paise,
            t.currency, t.status
     FROM payment_transactions t
     JOIN customer_bookings b ON b.id = t.booking_id
     WHERE t.id = $1 OR t.booking_id = $1
     ORDER BY t.created_at DESC
     LIMIT 1`,
    [id]
  );

  const tx = res.rows[0];
  if (!tx) {
    return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
  }
  if (session.role !== "ADMIN" && tx.user_id !== session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let gatewayStatus: unknown = null;
  if (tx.provider_payment_id) {
    try {
      const adapter = getPaymentAdapter(tx.provider);
      gatewayStatus = await adapter.retrievePaymentStatus(tx.provider_payment_id);
    } catch {
      gatewayStatus = null;
    }
  }

  return NextResponse.json({
    transaction: {
      id: tx.id,
      bookingId: tx.booking_id,
      provider: tx.provider,
      mode: tx.mode,
      providerOrderId: tx.provider_order_id,
      providerPaymentId: tx.provider_payment_id,
      amountPaise: tx.amount_paise,
      currency: tx.currency,
      status: tx.status,
      gatewayStatus,
    },
  });
}

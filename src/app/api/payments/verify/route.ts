import { NextResponse } from "next/server";
import { z } from "zod";
import { PaymentService } from "@/lib/payments/service";

const verifySchema = z.object({
  providerOrderId: z.string().trim().min(1, "Order ID is required."),
  providerPaymentId: z.string().trim().min(1, "Payment ID is required."),
  signature: z.string().trim().min(1, "Payment signature is required."),
  provider: z.string().optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid verification payload." },
      { status: 400 }
    );
  }

  try {
    const result = await PaymentService.verifyAndConfirmBooking({
      providerOrderId: parsed.data.providerOrderId,
      providerPaymentId: parsed.data.providerPaymentId,
      signature: parsed.data.signature,
      providerOverride: parsed.data.provider,
    });

    const b = result.booking;
    return NextResponse.json({
      ok: true,
      verified: true,
      booking: {
        id: b.id,
        referenceCode: b.reference_code,
        createdAt: b.created_at,
        status: b.status,
        paymentStatus: b.payment_status,
        customerName: b.customer_name,
        customerEmail: b.customer_email,
        customerPhone: b.customer_phone,
        items: b.items || [],
        subtotal: b.subtotal,
        serviceFee: b.service_fee,
        total: b.total,
        totalCommission: b.total_commission,
        totalHostPayout: b.total_host_payout,
        notes: b.notes || undefined,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Payment verification failed.",
      },
      { status: 400 }
    );
  }
}

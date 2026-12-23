import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/host-auth";
import { PaymentService } from "@/lib/payments/service";

const refundSchema = z.object({
  amountInr: z.coerce.number().positive().optional(),
  reason: z.string().trim().max(200).optional(),
});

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
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid refund payload." },
      { status: 400 }
    );
  }

  try {
    const refund = await PaymentService.processAdminRefund({
      transactionId: id,
      amountPaise: parsed.data.amountInr
        ? Math.round(parsed.data.amountInr * 100)
        : undefined,
      reason: parsed.data.reason,
      adminEmail: session.email,
    });

    return NextResponse.json({ ok: true, refund });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Unable to process refund.",
      },
      { status: 400 }
    );
  }
}

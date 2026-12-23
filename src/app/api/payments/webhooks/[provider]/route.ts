import { NextResponse } from "next/server";
import { PaymentService } from "@/lib/payments/service";

export async function POST(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const rawBody = await request.text();
  const headers: Record<string, string | undefined> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  try {
    const result = await PaymentService.handleWebhookEvent({
      provider,
      rawBody,
      headers,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Webhook verification failed.",
      },
      { status: 400 }
    );
  }
}

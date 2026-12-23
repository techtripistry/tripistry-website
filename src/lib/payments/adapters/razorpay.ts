import crypto from "node:crypto";
import { getRazorpayConfig } from "@/lib/payments/config";
import type {
  CreateOrderInput,
  CreateOrderResult,
  NormalizedWebhookEvent,
  PaymentAdapter,
  PaymentMode,
  PaymentResult,
  PaymentStatusResult,
  PaymentTransactionStatus,
  ProcessPaymentInput,
  RefundInput,
  RefundResult,
  VerifyPaymentInput,
  VerifyPaymentResult,
  WebhookInput,
} from "@/lib/payments/types";

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

function mapRazorpayStatus(status: string | undefined): PaymentTransactionStatus {
  switch ((status || "").toLowerCase()) {
    case "captured":
      return "captured";
    case "authorized":
      return "authorized";
    case "refunded":
      return "refunded";
    case "failed":
      return "failed";
    default:
      return "created";
  }
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export class RazorpayAdapter implements PaymentAdapter {
  public readonly providerName = "razorpay" as const;
  public readonly mode: PaymentMode;
  private readonly keyId: string;
  private readonly keySecret: string;
  private readonly webhookSecret: string;

  constructor() {
    const cfg = getRazorpayConfig();
    this.mode = cfg.mode;
    this.keyId = cfg.keyId;
    this.keySecret = cfg.keySecret;
    this.webhookSecret = cfg.webhookSecret;
  }

  private async request<T>(
    endpoint: string,
    options: { method?: "GET" | "POST"; body?: Record<string, unknown> } = {}
  ): Promise<T> {
    const auth = Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64");
    const res = await fetch(`${RAZORPAY_API_BASE}${endpoint}`, {
      method: options.method || "GET",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const errObj = data.error as { description?: string } | undefined;
      throw new Error(
        errObj?.description || `Razorpay API error (${res.status}).`
      );
    }
    return data as T;
  }

  async createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
    const order = await this.request<{
      id: string;
      amount: number;
      currency: string;
      status: string;
    }>("/orders", {
      method: "POST",
      body: {
        amount: input.amountPaise,
        currency: input.currency || "INR",
        receipt: input.receipt.slice(0, 40),
        notes: input.notes || {},
      },
    });

    return {
      provider: this.providerName,
      mode: this.mode,
      publicKeyId: this.keyId,
      providerOrderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
      status: mapRazorpayStatus(order.status),
      rawMetadata: order as unknown as Record<string, unknown>,
    };
  }

  async processPayment(input: ProcessPaymentInput): Promise<PaymentResult> {
    const captured = await this.request<{
      id: string;
      status: string;
    }>(`/payments/${encodeURIComponent(input.providerPaymentId)}/capture`, {
      method: "POST",
      body: {
        amount: input.amountPaise,
        currency: input.currency || "INR",
      },
    });

    return {
      providerPaymentId: captured.id,
      status: mapRazorpayStatus(captured.status),
      rawMetadata: captured as unknown as Record<string, unknown>,
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    const expectedSignature = crypto
      .createHmac("sha256", this.keySecret)
      .update(`${input.providerOrderId}|${input.providerPaymentId}`)
      .digest("hex");

    if (!timingSafeHexEqual(expectedSignature, input.signature.trim())) {
      return {
        verified: false,
        providerOrderId: input.providerOrderId,
        providerPaymentId: input.providerPaymentId,
        status: "failed",
        errorMessage: "Payment signature verification failed.",
      };
    }

    // Confirm authoritative status from Razorpay API
    const payment = await this.retrievePaymentStatus(input.providerPaymentId);
    let finalStatus = payment.status;
    if (finalStatus === "authorized") {
      const captured = await this.processPayment({
        providerPaymentId: input.providerPaymentId,
        amountPaise: payment.amountPaise,
        currency: payment.currency,
      });
      finalStatus = captured.status;
    }

    return {
      verified: finalStatus === "captured",
      providerOrderId: input.providerOrderId,
      providerPaymentId: input.providerPaymentId,
      status: finalStatus,
      rawMetadata: payment.rawMetadata,
      errorMessage:
        finalStatus === "captured"
          ? undefined
          : `Unexpected Razorpay payment status: ${finalStatus}`,
    };
  }

  async handleWebhook(input: WebhookInput): Promise<NormalizedWebhookEvent> {
    const signature =
      input.headers["x-razorpay-signature"] ||
      input.headers["X-Razorpay-Signature"] ||
      "";

    const expected = crypto
      .createHmac("sha256", this.webhookSecret)
      .update(input.rawBody)
      .digest("hex");

    if (!timingSafeHexEqual(expected, signature.trim())) {
      throw new Error("Invalid Razorpay webhook signature.");
    }

    const payload = JSON.parse(input.rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            error_description?: string;
          };
        };
        refund?: {
          entity?: {
            id?: string;
            payment_id?: string;
            amount?: number;
          };
        };
      };
    };

    const eventName = payload.event || "unknown";
    const paymentEntity = payload.payload?.payment?.entity;
    const refundEntity = payload.payload?.refund?.entity;

    const eventId =
      input.headers["x-razorpay-event-id"] ||
      `${eventName}:${paymentEntity?.id || refundEntity?.id || crypto.createHash("sha256").update(input.rawBody).digest("hex").slice(0, 16)}`;

    if (eventName === "payment.captured") {
      return {
        eventId,
        eventType: "payment.captured",
        providerOrderId: paymentEntity?.order_id,
        providerPaymentId: paymentEntity?.id,
        amountPaise: paymentEntity?.amount,
        rawEvent: payload as unknown as Record<string, unknown>,
      };
    }

    if (eventName === "payment.failed") {
      return {
        eventId,
        eventType: "payment.failed",
        providerOrderId: paymentEntity?.order_id,
        providerPaymentId: paymentEntity?.id,
        amountPaise: paymentEntity?.amount,
        errorMessage: paymentEntity?.error_description || "Payment failed at gateway.",
        rawEvent: payload as unknown as Record<string, unknown>,
      };
    }

    if (eventName === "refund.processed") {
      return {
        eventId,
        eventType: "refund.processed",
        providerPaymentId: refundEntity?.payment_id,
        providerRefundId: refundEntity?.id,
        amountPaise: refundEntity?.amount,
        rawEvent: payload as unknown as Record<string, unknown>,
      };
    }

    return {
      eventId,
      eventType: "ignored",
      rawEvent: payload as unknown as Record<string, unknown>,
    };
  }

  async processRefund(input: RefundInput): Promise<RefundResult> {
    const body: Record<string, unknown> = {};
    if (typeof input.amountPaise === "number" && input.amountPaise > 0) {
      body.amount = input.amountPaise;
    }
    if (input.reason) {
      body.notes = { reason: input.reason };
    }

    const refund = await this.request<{
      id: string;
      amount: number;
      status: string;
    }>(`/payments/${encodeURIComponent(input.providerPaymentId)}/refund`, {
      method: "POST",
      body,
    });

    return {
      providerRefundId: refund.id,
      amountPaise: refund.amount,
      status: refund.status || "processed",
      rawMetadata: refund as unknown as Record<string, unknown>,
    };
  }

  async retrievePaymentStatus(
    providerPaymentId: string
  ): Promise<PaymentStatusResult> {
    const payment = await this.request<{
      id: string;
      order_id?: string;
      amount: number;
      currency: string;
      status: string;
      method?: string;
    }>(`/payments/${encodeURIComponent(providerPaymentId)}`);

    return {
      providerPaymentId: payment.id,
      providerOrderId: payment.order_id,
      amountPaise: payment.amount,
      currency: payment.currency || "INR",
      status: mapRazorpayStatus(payment.status),
      method: payment.method,
      rawMetadata: payment as unknown as Record<string, unknown>,
    };
  }
}

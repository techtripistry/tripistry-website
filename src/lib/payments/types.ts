export type PaymentProviderName = "razorpay" | (string & {});
export type PaymentMode = "TEST" | "LIVE";

export type PaymentTransactionStatus =
  | "created"
  | "authorized"
  | "captured"
  | "failed"
  | "refunded"
  | "partially_refunded";

export interface CreateOrderInput {
  amountPaise: number;
  currency: string;
  receipt: string;
  idempotencyKey: string;
  notes?: Record<string, string>;
}

export interface CreateOrderResult {
  provider: PaymentProviderName;
  mode: PaymentMode;
  publicKeyId: string;
  providerOrderId: string;
  amountPaise: number;
  currency: string;
  status: PaymentTransactionStatus;
  rawMetadata: Record<string, unknown>;
}

export interface ProcessPaymentInput {
  providerPaymentId: string;
  amountPaise: number;
  currency: string;
}

export interface PaymentResult {
  providerPaymentId: string;
  status: PaymentTransactionStatus;
  rawMetadata: Record<string, unknown>;
}

export interface VerifyPaymentInput {
  providerOrderId: string;
  providerPaymentId: string;
  signature: string;
}

export interface VerifyPaymentResult {
  verified: boolean;
  providerOrderId: string;
  providerPaymentId: string;
  status: PaymentTransactionStatus;
  rawMetadata?: Record<string, unknown>;
  errorMessage?: string;
}

export interface WebhookInput {
  rawBody: string;
  headers: Record<string, string | undefined>;
}

export interface NormalizedWebhookEvent {
  eventId: string;
  eventType: "payment.captured" | "payment.failed" | "refund.processed" | "ignored";
  providerOrderId?: string;
  providerPaymentId?: string;
  providerRefundId?: string;
  amountPaise?: number;
  errorMessage?: string;
  rawEvent: Record<string, unknown>;
}

export interface RefundInput {
  providerPaymentId: string;
  amountPaise?: number;
  reason?: string;
}

export interface RefundResult {
  providerRefundId: string;
  amountPaise: number;
  status: string;
  rawMetadata: Record<string, unknown>;
}

export interface PaymentStatusResult {
  providerPaymentId: string;
  providerOrderId?: string;
  amountPaise: number;
  currency: string;
  status: PaymentTransactionStatus;
  method?: string;
  rawMetadata: Record<string, unknown>;
}

/**
 * Provider-independent payment gateway contract.
 * New providers (Stripe, Cashfree, PayPal, etc.) implement this interface
 * without changing core booking, commission, or checkout logic.
 */
export interface PaymentAdapter {
  readonly providerName: PaymentProviderName;
  readonly mode: PaymentMode;
  createOrder(input: CreateOrderInput): Promise<CreateOrderResult>;
  processPayment(input: ProcessPaymentInput): Promise<PaymentResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult>;
  handleWebhook(input: WebhookInput): Promise<NormalizedWebhookEvent>;
  processRefund(input: RefundInput): Promise<RefundResult>;
  retrievePaymentStatus(providerPaymentId: string): Promise<PaymentStatusResult>;
}

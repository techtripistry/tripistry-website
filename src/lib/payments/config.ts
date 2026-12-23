import type { PaymentMode } from "@/lib/payments/types";

export interface RazorpayConfig {
  mode: PaymentMode;
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

export function getActivePaymentProvider(): string {
  return (process.env.PAYMENT_PROVIDER || "razorpay").trim().toLowerCase();
}

export function getRazorpayConfig(): RazorpayConfig {
  const rawMode = (process.env.RAZORPAY_MODE || "TEST").trim().toUpperCase();
  const mode: PaymentMode = rawMode === "LIVE" ? "LIVE" : "TEST";

  const keyId =
    (mode === "LIVE"
      ? process.env.RAZORPAY_LIVE_KEY_ID || process.env.RAZORPAY_KEY_ID
      : process.env.RAZORPAY_TEST_KEY_ID || process.env.RAZORPAY_KEY_ID
    )?.trim() || "";

  const keySecret =
    (mode === "LIVE"
      ? process.env.RAZORPAY_LIVE_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET
      : process.env.RAZORPAY_TEST_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET
    )?.trim() || "";

  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || keySecret).trim();

  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured.");
  }

  if (mode === "LIVE" && keyId.startsWith("rzp_test_")) {
    throw new Error("RAZORPAY_MODE is LIVE but a test key (rzp_test_*) is configured.");
  }
  if (mode === "TEST" && keyId.startsWith("rzp_live_")) {
    throw new Error("RAZORPAY_MODE is TEST but a live key (rzp_live_*) is configured.");
  }

  return { mode, keyId, keySecret, webhookSecret };
}

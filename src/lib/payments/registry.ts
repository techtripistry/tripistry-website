import { RazorpayAdapter } from "@/lib/payments/adapters/razorpay";
import { getActivePaymentProvider } from "@/lib/payments/config";
import type { PaymentAdapter } from "@/lib/payments/types";

type AdapterFactory = () => PaymentAdapter;

const adapterFactories = new Map<string, AdapterFactory>([
  ["razorpay", () => new RazorpayAdapter()],
  // Future providers register here without touching core booking/checkout code:
  // ["stripe", () => new StripeAdapter()],
  // ["cashfree", () => new CashfreeAdapter()],
  // ["paypal", () => new PayPalAdapter()],
]);

export function registerPaymentAdapter(
  providerName: string,
  factory: AdapterFactory
): void {
  adapterFactories.set(providerName.trim().toLowerCase(), factory);
}

export function getPaymentAdapter(providerOverride?: string): PaymentAdapter {
  const key = (providerOverride || getActivePaymentProvider()).trim().toLowerCase();
  const factory = adapterFactories.get(key);
  if (!factory) {
    throw new Error(
      `Unsupported payment provider "${key}". Registered providers: ${Array.from(
        adapterFactories.keys()
      ).join(", ")}`
    );
  }
  return factory();
}

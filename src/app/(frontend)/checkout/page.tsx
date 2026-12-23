"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import type { DemoBooking } from "@/types";
import { formatINR } from "@/lib/utils";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, handler: (resp: unknown) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { hydrated, cart, cartSubtotal, user, clearCart, refreshSession, showToast } =
    useTripistry();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [notes, setNotes] = useState("");
  const [includeGst, setIncludeGst] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("gst") === "1";
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<DemoBooking | null>(null);
  const [checkoutNonce] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : String(Date.now())
  );

  const serviceFee = Math.round(cartSubtotal * 0.05);
  const taxAmount = includeGst ? Math.round(cartSubtotal * 0.18) : 0;
  const total = cartSubtotal + serviceFee + taxAmount;

  const idempotencyKey = useMemo(() => {
    const cartSig = cart
      .map(
        (i) =>
          `${i.id}:${i.quantity}:${i.checkIn || ""}:${i.checkOut || ""}:${i.guests || ""}`
      )
      .join("|");
    return `${checkoutNonce}:${includeGst ? "gst" : "nogst"}:${total}:${cartSig}`.slice(0, 128);
  }, [cart, checkoutNonce, includeGst, total]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError("Please fill in your name, email, and phone number.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          customerName: name.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          notes: notes.trim() || undefined,
          includeGst,
          items: cart,
          idempotencyKey,
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.orderId) {
        throw new Error(orderData.error || "Unable to initiate payment order.");
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        throw new Error("Unable to load Razorpay Checkout. Please check your connection.");
      }

      const rzp = new window.Razorpay({
        key: orderData.publicKeyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || "INR",
        name: "Tripistry Goa",
        description: `Booking ${orderData.referenceCode}`,
        order_id: orderData.orderId,
        prefill: {
          name: name.trim(),
          email: email.trim(),
          contact: phone.trim(),
        },
        theme: { color: "#056CB9" },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                provider: orderData.provider,
                providerOrderId: response.razorpay_order_id,
                providerPaymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.booking) {
              throw new Error(
                verifyData.error || "Payment verification failed."
              );
            }
            clearCart();
            await refreshSession();
            setConfirmed(verifyData.booking as DemoBooking);
            showToast(
              `Booking ${verifyData.booking.referenceCode} confirmed!`,
              "success"
            );
          } catch (err) {
            setError(
              err instanceof Error ? err.message : "Payment verification failed."
            );
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
      });

      rzp.on("payment.failed", (resp: unknown) => {
        const errPayload = resp as { error?: { description?: string } };
        setError(
          errPayload?.error?.description ||
            "Payment failed. Please try again with another method."
        );
        setSubmitting(false);
      });

      rzp.open();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to complete checkout."
      );
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <section className="py-14">
        <div className="tripistry-container">
          <div className="h-56 animate-pulse rounded-[16px] bg-[#FAF9F5]" />
        </div>
      </section>
    );
  }

  if (confirmed) {
    return (
      <section className="py-14 md:py-20">
        <div className="tripistry-container max-w-2xl">
          <div className="rounded-[18px] border border-[#23865A]/30 bg-white p-8 sm:p-10 text-center shadow-[0_10px_28px_rgba(0,0,0,0.06)] space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#23865A]/10 text-[#23865A]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <span className="inline-block rounded-full bg-[#EAF4FB] px-3 py-1 text-[12px] font-semibold text-[#056CB9]">
              Reference: {confirmed.referenceCode}
            </span>
            <h1 className="text-[28px] sm:text-[34px] font-bold text-[#171717]">
              Payment Verified &amp; Trip Confirmed!
            </h1>
            <p className="text-[15px] text-[#666666] leading-relaxed">
              Thank you, <strong className="text-[#171717]">{confirmed.customerName}</strong>.
              Your payment of {formatINR(confirmed.total)} is verified and your itinerary
              is saved under Account → Bookings.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-3">
              <Link
                href="/account"
                className={buttonStyles({ variant: "primary", size: "lg" })}
              >
                View My Bookings
              </Link>
              <Link
                href="/"
                className={buttonStyles({ variant: "outline", size: "lg" })}
              >
                Back to Homepage
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (cart.length === 0) {
    return (
      <section className="py-14">
        <div className="tripistry-container max-w-xl text-center space-y-4">
          <h1 className="text-[28px] font-bold text-[#171717]">
            Nothing to check out yet
          </h1>
          <p className="text-[15px] text-[#666666]">
            Add a Goa stay, experience, yacht, or store item before checking out.
          </p>
          <Link
            href="/stays"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Browse Goa Stays
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <h1 className="text-[30px] sm:text-[38px] font-bold tracking-tight text-[#171717] mb-8">
          Complete Your Reservation
        </h1>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-[16px] border border-[#E8E7E2] bg-white p-6 sm:p-8 space-y-5 shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
          >
            <h2 className="text-[20px] font-semibold text-[#171717]">
              Primary Traveler Details
            </h2>

            {error && (
              <div className="rounded-[8px] border border-[#D64545]/30 bg-[#D64545]/10 px-4 py-3 text-[13px] font-medium text-[#D64545]">
                {error}
              </div>
            )}

            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              required
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
              <Input
                label="WhatsApp / Mobile Number"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98220 00000"
                required
              />
            </div>

            <Textarea
              label="Special Requests / Arrival Notes (Optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Flight landing at Mopa (GOX) at 11:30 AM, vegetarian breakfast preference..."
            />

            <div className="flex items-start gap-2.5 rounded-[10px] bg-[#EAF4FB] p-4 text-[13px] text-[#171717]">
              <ShieldCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#056CB9]" />
              <span>
                Secured by <strong>Razorpay</strong> (UPI, Cards, Netbanking &amp;
                Wallets). Tripistry never stores your card or UPI PIN details.
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting}
            >
              <Lock className="h-4 w-4" />
              {submitting
                ? "Opening Secure Checkout..."
                : `Pay & Confirm Booking · ${formatINR(total)}`}
            </Button>
          </form>

          <div className="lg:col-span-5">
            <div className="rounded-[16px] border border-[#E8E7E2] bg-[#FAF9F5] p-6 space-y-4">
              <h2 className="text-[20px] font-semibold text-[#171717]">
                Order &amp; Itinerary Items ({cart.length})
              </h2>
              <div className="space-y-3 divide-y divide-[#E8E7E2]">
                {cart.map((item) => (
                  <div key={item.id} className="pt-3 first:pt-0 flex justify-between gap-3">
                    <div>
                      <p className="text-[14px] font-semibold text-[#171717]">
                        {item.title}
                      </p>
                      <p className="text-[12px] text-[#666666]">
                        {item.subtitle} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="text-[14px] font-semibold text-[#171717] shrink-0">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <label className="flex items-start gap-2.5 rounded-[10px] border border-[#E8E7E2] bg-white p-3.5 text-[13px] text-[#171717] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeGst}
                  onChange={(e) => setIncludeGst(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#056CB9]"
                />
                <span>
                  <strong>Add 18% GST</strong> (calculated exclusively on the service price of{" "}
                  {formatINR(cartSubtotal)}, excluding platform fees)
                </span>
              </label>

              <div className="space-y-2 border-t border-[#E8E7E2] pt-4 text-[14px]">
                <div className="flex justify-between text-[#666666]">
                  <span>Service Price (Subtotal)</span>
                  <span>{formatINR(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-[#666666]">
                  <span>Concierge &amp; Platform Fee (5%)</span>
                  <span>{formatINR(serviceFee)}</span>
                </div>
                {includeGst && (
                  <div className="flex justify-between text-[#666666]">
                    <span>GST (18% on service price)</span>
                    <span>{formatINR(taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 text-[17px] font-bold text-[#171717]">
                  <span>Total</span>
                  <span className="text-[#056CB9]">{formatINR(total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

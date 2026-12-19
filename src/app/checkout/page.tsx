"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import type { DemoBooking } from "@/types";
import { formatINR } from "@/lib/utils";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";

export default function CheckoutPage() {
  const { hydrated, cart, cartSubtotal, user, createBooking } = useTripistry();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<DemoBooking | null>(null);

  const serviceFee = Math.round(cartSubtotal * 0.05);
  const total = cartSubtotal + serviceFee;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError("Please fill in your name, email, and phone number.");
      return;
    }
    setError("");
    const booking = createBooking({
      customerName: name.trim(),
      customerEmail: email.trim(),
      customerPhone: phone.trim(),
      notes: notes.trim() || undefined,
    });
    setConfirmed(booking);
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
              Your Goa Trip Is Reserved!
            </h1>
            <p className="text-[15px] text-[#666666] leading-relaxed">
              Thank you, <strong className="text-[#171717]">{confirmed.customerName}</strong>.
              Your itinerary summary ({formatINR(confirmed.total)}) is saved in
              your browser under Account → Bookings.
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
              placeholder="Aarav Naik"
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
                Static preview mode: no online payment is charged. Confirming
                generates an instant local booking reference.
              </span>
            </div>

            <Button type="submit" variant="primary" size="lg" fullWidth>
              Confirm Booking · {formatINR(total)}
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

              <div className="space-y-2 border-t border-[#E8E7E2] pt-4 text-[14px]">
                <div className="flex justify-between text-[#666666]">
                  <span>Subtotal</span>
                  <span>{formatINR(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-[#666666]">
                  <span>Concierge Fee (5%)</span>
                  <span>{formatINR(serviceFee)}</span>
                </div>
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

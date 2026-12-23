"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Users } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { formatGuestSummary, normalizeGuestBreakdown } from "@/lib/pricing";
import { formatINR } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { GuestBreakdownSelector } from "@/components/listings/GuestBreakdownSelector";

export default function CartPage() {
  const {
    hydrated,
    cart,
    cartSubtotal,
    updateCartQuantity,
    updateCartGuests,
    removeFromCart,
  } = useTripistry();
  const [editingGuestItemId, setEditingGuestItemId] = useState<string | null>(null);
  const [includeGst, setIncludeGst] = useState(false);

  const serviceFee = Math.round(cartSubtotal * 0.05);
  const taxAmount = includeGst ? Math.round(cartSubtotal * 0.18) : 0;
  const total = cartSubtotal + serviceFee + taxAmount;

  if (!hydrated) {
    return (
      <section className="py-14">
        <div className="tripistry-container">
          <div className="h-48 animate-pulse rounded-[16px] bg-[#FAF9F5]" />
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <div className="mb-8">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
            Unified Trip Bag
          </span>
          <h1 className="mt-1.5 text-[30px] sm:text-[38px] font-bold tracking-tight text-[#171717]">
            Your Goa Itinerary &amp; Store Cart
          </h1>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-[18px] border border-[#E8E7E2] bg-[#FAF9F5] p-10 sm:p-14 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF4FB] text-[#056CB9]">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h2 className="text-[22px] font-semibold text-[#171717]">
              Your Tripistry cart is currently empty
            </h2>
            <p className="mx-auto max-w-md text-[15px] text-[#666666]">
              Explore handpicked Goa villas, Grand Island scuba dives, private
              yachts, or Goan artisanal keepsakes to build your trip.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/stays"
                className={buttonStyles({ variant: "primary", size: "md" })}
              >
                Explore Villas
              </Link>
              <Link
                href="/experiences"
                className={buttonStyles({ variant: "outline", size: "md" })}
              >
                Browse Experiences
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-4">
              {cart.map((item) => {
                const supportsGuests =
                  item.kind === "experience" ||
                  item.kind === "stay" ||
                  Boolean(item.guestBreakdown);
                const guestBreakdown = normalizeGuestBreakdown(
                  item.guestBreakdown ?? {
                    adults: Math.max(1, item.guests ?? 2),
                    children: 0,
                    infants: 0,
                  }
                );
                const isEditingGuests = editingGuestItemId === item.id;

                return (
                  <div
                    key={item.id}
                    className="rounded-[15px] border border-[#E8E7E2] bg-white p-4 sm:p-5 shadow-[0_4px_16px_rgba(0,0,0,0.04)] space-y-4"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="relative aspect-[4/3] w-full sm:w-36 shrink-0 overflow-hidden rounded-[10px] bg-[#FAF9F5]">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          sizes="160px"
                          className="object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="blue" className="capitalize">
                            {item.kind}
                          </Badge>
                          {item.metaLabel && (
                            <span className="text-[12px] text-[#666666]">
                              {item.metaLabel}
                            </span>
                          )}
                          {guestBreakdown.infants > 0 && supportsGuests && (
                            <span className="rounded-full bg-[#23865A]/10 px-2 py-0.5 text-[11px] font-medium text-[#23865A]">
                              Infants free
                            </span>
                          )}
                        </div>
                        <h2 className="text-[17px] font-semibold text-[#171717]">
                          {item.title}
                        </h2>
                        <p className="text-[13px] text-[#666666]">{item.subtitle}</p>
                        <p className="text-[14px] font-medium text-[#056CB9]">
                          {formatINR(item.unitPrice)}{" "}
                          {item.kind === "experience"
                            ? "per paying guest (adults & children)"
                            : item.kind === "stay"
                              ? "per night"
                              : "per unit"}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3">
                        {item.kind === "experience" ? (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingGuestItemId(isEditingGuests ? null : item.id)
                            }
                            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-[#FAF9F5] px-3 py-1.5 text-[13px] font-medium text-[#171717] transition-colors hover:border-[#056CB9] hover:text-[#056CB9] cursor-pointer"
                          >
                            <Users className="h-3.5 w-3.5 text-[#056CB9]" />
                            {isEditingGuests ? "Done Editing Guests" : "Edit Guests"}
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            {supportsGuests && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingGuestItemId(isEditingGuests ? null : item.id)
                                }
                                className="inline-flex items-center gap-1 rounded-[8px] border border-[#E8E7E2] bg-[#FAF9F5] px-2.5 py-1.5 text-[12px] font-medium text-[#171717] transition-colors hover:border-[#056CB9] hover:text-[#056CB9] cursor-pointer"
                              >
                                <Users className="h-3.5 w-3.5 text-[#056CB9]" />
                                Guests
                              </button>
                            )}
                            <div className="flex items-center gap-2 rounded-[8px] border border-[#E8E7E2] px-2 py-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQuantity(item.id, item.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                                className="flex h-7 w-7 items-center justify-center rounded hover:bg-[#FAF9F5] cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-6 text-center text-[14px] font-semibold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQuantity(item.id, item.quantity + 1)
                                }
                                aria-label="Increase quantity"
                                className="flex h-7 w-7 items-center justify-center rounded hover:bg-[#FAF9F5] cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-3">
                          <span className="text-[17px] font-bold text-[#171717]">
                            {formatINR(item.unitPrice * item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            aria-label={`Remove ${item.title}`}
                            className="rounded-[6px] p-1.5 text-[#929292] transition-colors hover:bg-[#D64545]/10 hover:text-[#D64545] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {isEditingGuests && supportsGuests && (
                      <div className="border-t border-[#E8E7E2] pt-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#666666]">
                          <span>
                            Selected:{" "}
                            <strong className="text-[#171717]">
                              {formatGuestSummary(guestBreakdown)}
                            </strong>
                          </span>
                          <span className="font-medium text-[#23865A]">
                            Infants under 2 are free (₹0)
                          </span>
                        </div>
                        <GuestBreakdownSelector
                          value={guestBreakdown}
                          onChange={(next) => updateCartGuests(item.id, next)}
                          maxPayingGuests={12}
                          compact
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-[16px] border border-[#E8E7E2] bg-[#FAF9F5] p-6 space-y-4 lg:sticky lg:top-24">
                <h2 className="text-[20px] font-semibold text-[#171717]">
                  Booking Summary
                </h2>
                <div className="space-y-2.5 border-y border-[#E8E7E2] py-4 text-[14px]">
                  <div className="flex justify-between text-[#666666]">
                    <span>Service Price (Subtotal)</span>
                    <span className="font-medium text-[#171717]">
                      {formatINR(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#666666]">
                    <span>Concierge &amp; Platform Fee (5%)</span>
                    <span className="font-medium text-[#171717]">
                      {formatINR(serviceFee)}
                    </span>
                  </div>
                  {includeGst && (
                    <div className="flex justify-between text-[#666666]">
                      <span>GST (18% on service price)</span>
                      <span className="font-medium text-[#171717]">
                        {formatINR(taxAmount)}
                      </span>
                    </div>
                  )}
                </div>

                <label className="flex items-start gap-2.5 rounded-[10px] border border-[#E8E7E2] bg-white p-3 text-[12px] text-[#444444] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeGst}
                    onChange={(e) => setIncludeGst(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#056CB9]"
                  />
                  <span>
                    Add <strong>18% GST</strong> on service price only (excludes platform fee)
                  </span>
                </label>

                <div className="flex justify-between text-[18px] font-bold text-[#171717]">
                  <span>Total Payable</span>
                  <span className="text-[#056CB9]">{formatINR(total)}</span>
                </div>

                <Link
                  href={includeGst ? "/checkout?gst=1" : "/checkout"}
                  className={buttonStyles({
                    variant: "primary",
                    size: "lg",
                    fullWidth: true,
                  })}
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="text-[12px] text-[#666666] leading-relaxed">
                  Checkout saves your verified reservation directly to your
                  Tripistry account and sends a confirmation email.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

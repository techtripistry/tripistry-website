"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addDays, format, isValid, parse } from "date-fns";
import { Calendar, Check, Clock, Heart, ShoppingBag, Users } from "lucide-react";
import type { Experience, GuestBreakdown, Rental, Stay, StoreProduct } from "@/types";
import { useTripistry } from "@/context/TripistryProvider";
import {
  calculateExperiencePricing,
  DEFAULT_GUEST_BREAKDOWN,
  formatGuestSummary,
  getPayingGuestCount,
  parseCapacityLimit,
} from "@/lib/pricing";
import { calculateNights, cn, formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/date-picker";
import { GuestBreakdownSelector } from "@/components/listings/GuestBreakdownSelector";

export function StayBookingWidget({ stay }: { stay: Stay }) {
  const router = useRouter();
  const { addToCart, isFavorite, toggleFavorite, hydrated } = useTripistry();
  const [checkIn, setCheckIn] = useState("2026-12-26");
  const [checkOut, setCheckOut] = useState("2026-12-29");
  const [guests, setGuests] = useState<GuestBreakdown>({
    ...DEFAULT_GUEST_BREAKDOWN,
    adults: Math.min(4, Math.max(1, stay.maxGuests)),
  });

  const nights = calculateNights(checkIn, checkOut);
  const subtotal = stay.pricePerNight * nights;
  const payingGuests = getPayingGuestCount(guests);
  const saved = hydrated && isFavorite(stay.slug);

  const parsedCheckIn = parse(checkIn, "yyyy-MM-dd", new Date());
  const minCheckOutDate = isValid(parsedCheckIn)
    ? addDays(parsedCheckIn, 1)
    : undefined;

  function handleCheckInChange(nextIn: string) {
    setCheckIn(nextIn);
    const inDate = parse(nextIn, "yyyy-MM-dd", new Date());
    const outDate = parse(checkOut, "yyyy-MM-dd", new Date());
    if (isValid(inDate) && (!isValid(outDate) || outDate <= inDate)) {
      setCheckOut(format(addDays(inDate, 1), "yyyy-MM-dd"));
    }
  }

  function handleAddToCart(redirectToCheckout: boolean) {
    addToCart({
      kind: "stay",
      itemId: stay.id,
      slug: stay.slug,
      title: stay.title,
      subtitle: `${stay.location} · ${nights} ${nights === 1 ? "Night" : "Nights"}`,
      image: stay.image,
      unitPrice: stay.pricePerNight,
      quantity: nights,
      checkIn,
      checkOut,
      guests: payingGuests,
      guestBreakdown: guests,
      metaLabel: formatGuestSummary(guests),
    });
    if (redirectToCheckout) {
      router.push("/cart");
    }
  }

  return (
    <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-6 shadow-[0_10px_28px_rgba(0,0,0,0.06)] space-y-5">
      <div className="flex items-baseline justify-between border-b border-[#E8E7E2] pb-4">
        <div>
          <span className="text-[24px] font-bold text-[#171717]">
            {formatINR(stay.pricePerNight)}
          </span>
          <span className="text-[14px] text-[#666666]"> / night</span>
        </div>
        <button
          type="button"
          onClick={() => toggleFavorite(stay.slug, stay.title)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] px-3 py-1.5 text-[13px] font-medium transition-all duration-150 active:scale-95 cursor-pointer",
            saved ? "text-[#056CB9] border-[#056CB9]/30 bg-[#EAF4FB]" : "text-[#666666] hover:border-[#056CB9]/30"
          )}
        >
          <Heart
            key={saved ? "saved" : "unsaved"}
            className={cn("h-4 w-4", saved && "fill-current animate-heart-pop")}
          />
          {saved ? "Saved" : "Save"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <DatePicker
          id="stay-checkin"
          label="Check-In"
          value={checkIn}
          onChange={handleCheckInChange}
          displayFormat="dd MMM yy"
        />
        <DatePicker
          id="stay-checkout"
          label="Check-Out"
          value={checkOut}
          onChange={setCheckOut}
          minDate={minCheckOutDate}
          displayFormat="dd MMM yy"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#171717]">
            <Users className="h-3.5 w-3.5 text-[#056CB9]" />
            Guests (Max {stay.maxGuests} adults &amp; children)
          </span>
          <span className="text-[11px] font-medium text-[#23865A]">
            Infants free
          </span>
        </div>
        <GuestBreakdownSelector
          value={guests}
          onChange={setGuests}
          maxPayingGuests={stay.maxGuests}
          compact
        />
      </div>

      <div className="rounded-[10px] bg-[#FAF9F5] p-4 space-y-2 text-[14px]">
        <div className="flex justify-between text-[#666666]">
          <span>
            {formatINR(stay.pricePerNight)} × {nights}{" "}
            {nights === 1 ? "night" : "nights"}
          </span>
          <span className="font-medium text-[#171717]">{formatINR(subtotal)}</span>
        </div>
        {guests.infants > 0 && (
          <div className="flex justify-between text-[13px] text-[#666666]">
            <span>
              {guests.infants} {guests.infants === 1 ? "Infant" : "Infants"} (Under 2)
            </span>
            <span className="font-medium text-[#23865A]">Free ({formatINR(0)})</span>
          </div>
        )}
        <div className="flex justify-between border-t border-[#E8E7E2] pt-2 font-semibold text-[#171717]">
          <span>Estimated Stay Total</span>
          <span className="text-[#056CB9]">{formatINR(subtotal)}</span>
        </div>
      </div>

      <div className="space-y-2.5">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => handleAddToCart(true)}
        >
          Reserve Stay
        </Button>
        <Button
          variant="outline"
          size="md"
          fullWidth
          onClick={() => handleAddToCart(false)}
        >
          <ShoppingBag className="h-4 w-4" />
          Add to Trip Cart
        </Button>
      </div>

      <p className="text-[12px] text-[#666666] leading-relaxed">
        {stay.cancellationPolicy}
      </p>
    </div>
  );
}

export function ExperienceBookingWidget({
  experience,
}: {
  experience: Experience;
}) {
  const router = useRouter();
  const { addToCart } = useTripistry();
  const [date, setDate] = useState("2026-12-27");
  const [timeSlot, setTimeSlot] = useState(experience.timeSlots[0] || "08:00 AM");
  const [guests, setGuests] = useState<GuestBreakdown>(DEFAULT_GUEST_BREAKDOWN);

  const pricing = calculateExperiencePricing({
    pricePerPerson: experience.pricePerPerson,
    guests,
  });

  function handleBook(goToCart: boolean) {
    addToCart({
      kind: "experience",
      itemId: experience.id,
      slug: experience.slug,
      title: experience.title,
      subtitle: `${experience.location} · ${date} (${timeSlot})`,
      image: experience.image,
      unitPrice: experience.pricePerPerson,
      quantity: pricing.payingGuests,
      date,
      timeSlot,
      guests: pricing.payingGuests,
      guestBreakdown: guests,
      metaLabel: formatGuestSummary(guests),
    });
    if (goToCart) router.push("/cart");
  }

  return (
    <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-6 shadow-[0_10px_28px_rgba(0,0,0,0.06)] space-y-5">
      <div className="border-b border-[#E8E7E2] pb-4">
        <span className="text-[24px] font-bold text-[#171717]">
          {formatINR(experience.pricePerPerson)}
        </span>
        <span className="text-[14px] text-[#666666]"> / person</span>
      </div>

      <DatePicker
        id="exp-preferred-date"
        label="Preferred Date"
        value={date}
        onChange={setDate}
      />

      <div className="space-y-1.5">
        <span className="block text-[13px] font-medium text-[#171717]">
          Select Time Slot
        </span>
        <div className="flex flex-wrap gap-2">
          {experience.timeSlots.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setTimeSlot(slot)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-2 text-[13px] font-medium cursor-pointer transition-colors",
                timeSlot === slot
                  ? "border-[#056CB9] bg-[#EAF4FB] text-[#056CB9]"
                  : "border-[#E8E7E2] bg-white text-[#666666] hover:border-[#056CB9]/40"
              )}
            >
              <Clock className="h-3.5 w-3.5" />
              {slot}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#171717]">
            <Users className="h-3.5 w-3.5 text-[#056CB9]" />
            Travelers
          </span>
          <span className="text-[11px] font-medium text-[#23865A]">
            Infants free
          </span>
        </div>
        <GuestBreakdownSelector
          value={guests}
          onChange={setGuests}
          maxPayingGuests={12}
          compact
        />
      </div>

      <div className="rounded-[10px] bg-[#FAF9F5] p-4 space-y-2 text-[14px]">
        <div className="flex justify-between text-[#666666]">
          <span>
            {pricing.adults} {pricing.adults === 1 ? "Adult" : "Adults"} ×{" "}
            {formatINR(experience.pricePerPerson)}
          </span>
          <span className="font-medium text-[#171717]">
            {formatINR(pricing.adultTotal)}
          </span>
        </div>
        {pricing.children > 0 && (
          <div className="flex justify-between text-[#666666]">
            <span>
              {pricing.children} {pricing.children === 1 ? "Child" : "Children"} ×{" "}
              {formatINR(experience.pricePerPerson)}
            </span>
            <span className="font-medium text-[#171717]">
              {formatINR(pricing.childTotal)}
            </span>
          </div>
        )}
        {pricing.infants > 0 && (
          <div className="flex justify-between text-[13px] text-[#666666]">
            <span>
              {pricing.infants} {pricing.infants === 1 ? "Infant" : "Infants"} (Under 2)
            </span>
            <span className="font-medium text-[#23865A]">
              Free ({formatINR(0)})
            </span>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-[#E8E7E2] pt-2 font-semibold text-[#171717]">
          <span>
            Total ({pricing.payingGuests}{" "}
            {pricing.payingGuests === 1 ? "paying guest" : "paying guests"})
          </span>
          <span className="text-[18px] text-[#056CB9]">
            {formatINR(pricing.total)}
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => handleBook(true)}
        >
          Book Experience
        </Button>
        <Button
          variant="outline"
          size="md"
          fullWidth
          onClick={() => handleBook(false)}
        >
          Add to Trip Cart
        </Button>
      </div>
    </div>
  );
}

export function RentalBookingWidget({ rental }: { rental: Rental }) {
  const router = useRouter();
  const { addToCart } = useTripistry();
  const [date, setDate] = useState("2026-12-27");
  const [units, setUnits] = useState(rental.priceUnit === "hour" ? 2 : 1);
  const supportsPassengerGuests =
    rental.category === "Private Yacht Charter" ||
    rental.category === "Chauffeur Cab & Transfer";
  const maxPassengerCapacity = parseCapacityLimit(rental.capacity, 12);
  const [guests, setGuests] = useState<GuestBreakdown>(DEFAULT_GUEST_BREAKDOWN);

  const total = rental.price * units;
  const payingGuests = getPayingGuestCount(guests);

  function handleBook(goToCart: boolean) {
    const guestLabel = supportsPassengerGuests
      ? ` · ${formatGuestSummary(guests)}`
      : "";
    addToCart({
      kind: "rental",
      itemId: rental.id,
      slug: rental.slug,
      title: rental.title,
      subtitle: `${rental.location} · ${units} ${rental.priceUnit}(s)`,
      image: rental.image,
      unitPrice: rental.price,
      quantity: units,
      date,
      ...(supportsPassengerGuests
        ? {
            guests: payingGuests,
            guestBreakdown: guests,
          }
        : {}),
      metaLabel: `${units} ${rental.priceUnit}(s)${guestLabel}`,
    });
    if (goToCart) router.push("/cart");
  }

  return (
    <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-6 shadow-[0_10px_28px_rgba(0,0,0,0.06)] space-y-5">
      <div className="border-b border-[#E8E7E2] pb-4">
        <span className="text-[24px] font-bold text-[#171717]">
          {formatINR(rental.price)}
        </span>
        <span className="text-[14px] text-[#666666]"> / {rental.priceUnit}</span>
      </div>

      <DatePicker
        id="rental-pickup-date"
        label="Pickup / Charter Date"
        value={date}
        onChange={setDate}
      />

      <div className="flex items-center justify-between rounded-[10px] border border-[#E8E7E2] px-3.5 py-2.5">
        <span className="inline-flex items-center gap-2 text-[14px] font-medium text-[#171717]">
          <Calendar className="h-4 w-4 text-[#056CB9]" />
          Duration ({rental.priceUnit}s)
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setUnits((u) => Math.max(1, u - 1))}
            className="h-8 w-8 rounded-[6px] border border-[#E8E7E2] text-[16px] font-semibold transition-all duration-150 hover:bg-[#FAF9F5] active:scale-95 cursor-pointer"
          >
            -
          </button>
          <span className="w-5 text-center text-[15px] font-semibold">
            {units}
          </span>
          <button
            type="button"
            onClick={() => setUnits((u) => Math.min(14, u + 1))}
            className="h-8 w-8 rounded-[6px] border border-[#E8E7E2] text-[16px] font-semibold transition-all duration-150 hover:bg-[#FAF9F5] active:scale-95 cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      {supportsPassengerGuests && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#171717]">
              <Users className="h-3.5 w-3.5 text-[#056CB9]" />
              Passengers (Max {maxPassengerCapacity})
            </span>
            <span className="text-[11px] font-medium text-[#23865A]">
              Infants free
            </span>
          </div>
          <GuestBreakdownSelector
            value={guests}
            onChange={setGuests}
            maxPayingGuests={maxPassengerCapacity}
            compact
          />
        </div>
      )}

      <div className="rounded-[10px] bg-[#FAF9F5] p-4 space-y-2 text-[14px]">
        {supportsPassengerGuests && guests.infants > 0 && (
          <div className="flex justify-between text-[13px] text-[#666666]">
            <span>
              {guests.infants} {guests.infants === 1 ? "Infant" : "Infants"} (Under 2)
            </span>
            <span className="font-medium text-[#23865A]">Free ({formatINR(0)})</span>
          </div>
        )}
        <div className="flex items-center justify-between font-semibold">
          <span>Estimated Rental Total</span>
          <span className="text-[18px] text-[#056CB9]">{formatINR(total)}</span>
        </div>
      </div>

      <div className="space-y-2.5">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => handleBook(true)}
        >
          Reserve Now
        </Button>
        <Button
          variant="outline"
          size="md"
          fullWidth
          onClick={() => handleBook(false)}
        >
          Add to Cart
        </Button>
      </div>
    </div>
  );
}

export function StorePurchaseWidget({ product }: { product: StoreProduct }) {
  const router = useRouter();
  const { addToCart } = useTripistry();
  const [qty, setQty] = useState(1);

  function handleBuy(goToCart: boolean) {
    addToCart({
      kind: "store",
      itemId: product.id,
      slug: product.slug,
      title: product.title,
      subtitle: product.origin,
      image: product.image,
      unitPrice: product.price,
      quantity: qty,
      metaLabel: product.weightOrSize,
    });
    if (goToCart) router.push("/cart");
  }

  return (
    <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-6 shadow-[0_10px_28px_rgba(0,0,0,0.06)] space-y-5">
      <div className="flex items-baseline gap-2.5 border-b border-[#E8E7E2] pb-4">
        <span className="text-[24px] font-bold text-[#171717]">
          {formatINR(product.price)}
        </span>
        {product.compareAtPrice && (
          <span className="text-[15px] text-[#929292] line-through">
            {formatINR(product.compareAtPrice)}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between rounded-[10px] border border-[#E8E7E2] px-3.5 py-2.5">
        <span className="text-[14px] font-medium text-[#171717]">Quantity</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="h-8 w-8 rounded-[6px] border border-[#E8E7E2] text-[16px] font-semibold transition-all duration-150 hover:bg-[#FAF9F5] active:scale-95 cursor-pointer"
          >
            -
          </button>
          <span className="w-5 text-center text-[15px] font-semibold">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(10, q + 1))}
            className="h-8 w-8 rounded-[6px] border border-[#E8E7E2] text-[16px] font-semibold transition-all duration-150 hover:bg-[#FAF9F5] active:scale-95 cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => handleBuy(true)}
        >
          Buy Now · {formatINR(product.price * qty)}
        </Button>
        <Button
          variant="outline"
          size="md"
          fullWidth
          onClick={() => handleBuy(false)}
        >
          <ShoppingBag className="h-4 w-4" />
          Add to Cart
        </Button>
      </div>

      <div className="flex items-center gap-2 text-[13px] text-[#056CB9]">
        <Check className="h-4 w-4" />
        <span>In stock · Ships Pan-India or delivers to your Goa villa</span>
      </div>
    </div>
  );
}

import type { GuestBreakdown } from "@/types";

export const DEFAULT_GUEST_BREAKDOWN: GuestBreakdown = {
  adults: 2,
  children: 0,
  infants: 0,
};

export const MAX_INFANTS = 5;

export function normalizeGuestBreakdown(
  input: Partial<GuestBreakdown> | undefined,
  maxPayingGuests?: number
): GuestBreakdown {
  let adults = Math.max(1, Math.floor(Number(input?.adults ?? 1)));
  let children = Math.max(0, Math.floor(Number(input?.children ?? 0)));
  const infants = Math.min(
    MAX_INFANTS,
    Math.max(0, Math.floor(Number(input?.infants ?? 0)))
  );

  if (typeof maxPayingGuests === "number" && maxPayingGuests >= 1) {
    if (adults > maxPayingGuests) {
      adults = maxPayingGuests;
    }
    const remaining = Math.max(0, maxPayingGuests - adults);
    if (children > remaining) {
      children = remaining;
    }
  }

  return { adults, children, infants };
}

export function getPayingGuestCount(guests: GuestBreakdown): number {
  return Math.max(1, guests.adults + guests.children);
}

export function formatGuestSummary(guests: GuestBreakdown): string {
  const parts: string[] = [
    `${guests.adults} ${guests.adults === 1 ? "Adult" : "Adults"}`,
  ];
  if (guests.children > 0) {
    parts.push(
      `${guests.children} ${guests.children === 1 ? "Child" : "Children"}`
    );
  }
  if (guests.infants > 0) {
    parts.push(
      `${guests.infants} ${guests.infants === 1 ? "Infant" : "Infants"} (Free)`
    );
  }
  return parts.join(", ");
}

export function calculateExperiencePricing({
  pricePerPerson,
  guests,
  childPrice,
}: {
  pricePerPerson: number;
  guests: GuestBreakdown;
  childPrice?: number;
}) {
  const normalized = normalizeGuestBreakdown(guests);
  const resolvedChildPrice = childPrice ?? pricePerPerson;
  const adultTotal = normalized.adults * pricePerPerson;
  const childTotal = normalized.children * resolvedChildPrice;
  const infantTotal = 0; // Infants under 2 are always free of charge
  const payingGuests = normalized.adults + normalized.children;

  return {
    adults: normalized.adults,
    children: normalized.children,
    infants: normalized.infants,
    payingGuests,
    adultTotal,
    childTotal,
    infantTotal,
    total: adultTotal + childTotal,
  };
}

export function parseCapacityLimit(
  capacityText: string | undefined,
  fallback = 12
): number {
  if (!capacityText) return fallback;
  const match = capacityText.match(/\d+/);
  if (!match) return fallback;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

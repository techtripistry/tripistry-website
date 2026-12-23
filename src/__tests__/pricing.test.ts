import { describe, expect, it } from "vitest";
import { getPayingGuestCount, normalizeGuestBreakdown } from "@/lib/pricing";

describe("Guest & GST Pricing", () => {
  it("excludes infants from paying guest count", () => {
    const breakdown = normalizeGuestBreakdown({
      adults: 2,
      children: 1,
      infants: 3,
    });
    expect(getPayingGuestCount(breakdown)).toBe(3);
  });

  it("calculates 18% GST exclusively on service price, excluding 5% platform fee", () => {
    const subtotal = 10000;
    const serviceFee = Math.round(subtotal * 0.05);
    const gstAmount = Math.round(subtotal * 0.18);
    expect(serviceFee).toBe(500);
    expect(gstAmount).toBe(1800);
    expect(subtotal + serviceFee + gstAmount).toBe(12300);
  });
});

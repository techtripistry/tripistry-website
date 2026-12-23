import { describe, expect, it } from "vitest";
import { calculateLineCommission } from "@/lib/commissions";

describe("Platform Commission Rules", () => {
  const rateMap = new Map<"stay" | "experience" | "rental" | "store", number>([
    ["stay", 12],
    ["experience", 15],
    ["rental", 10],
    ["store", 10],
  ]);

  it("charges 0% commission for internal platform properties", () => {
    const result = calculateLineCommission({
      amount: 10000,
      ownerType: "internal",
      serviceType: "stay",
      rateMap,
    });
    expect(result.commissionPercent).toBe(0);
    expect(result.commissionAmount).toBe(0);
    expect(result.hostPayoutAmount).toBe(0);
  });

  it("charges configured service-type commission for external host listings", () => {
    const result = calculateLineCommission({
      amount: 10000,
      ownerType: "external",
      serviceType: "stay",
      rateMap,
    });
    expect(result.commissionPercent).toBe(12);
    expect(result.commissionAmount).toBe(1200);
    expect(result.hostPayoutAmount).toBe(8800);
  });
});

import { describe, expect, it } from "vitest";
import {
  computePercentCommission,
  resolveServiceCommissionRule,
  type CommissionRule,
} from "@/lib/commissions";
import {
  applyPropertyAttribution,
  calculateManualPayoutBreakdown,
  generateEarnerReferralCode,
  generateHostReferralCode,
  normalizeChannel,
  parseAffiliateCookie,
  serializeAffiliateCookie,
} from "@/lib/referrals";

describe("Host Referral & Earner Affiliate Core Logic", () => {
  it("generates unique-format TRP-XXXXX and ERN-XXXXX codes", () => {
    const hostCode = generateHostReferralCode();
    const earnerCode = generateEarnerReferralCode();
    expect(hostCode).toMatch(/^TRP-[A-HJ-NP-Z2-9]{5}$/);
    expect(earnerCode).toMatch(/^ERN-[A-HJ-NP-Z2-9]{5}$/);
  });

  it("supports per-property Last-Click Wins attribution across multi-item carts", () => {
    const t0 = 1_700_000_000_000;
    let map = parseAffiliateCookie(null);

    // Earner A clicks Property A
    map = applyPropertyAttribution({
      existing: map,
      slug: "villa-a",
      entry: {
        source: "earner_affiliate_link",
        earnerUserId: "earner-a",
        channel: "whatsapp",
      },
      cookieDurationDays: 30,
      now: t0,
    });

    // Earner B clicks Property A later (most recent click replaces Earner A for villa-a)
    map = applyPropertyAttribution({
      existing: map,
      slug: "villa-a",
      entry: {
        source: "earner_affiliate_link",
        earnerUserId: "earner-b",
        channel: "instagram",
      },
      cookieDurationDays: 30,
      now: t0 + 1000,
    });

    // Earner C clicks Property B (must NOT overwrite villa-a!)
    map = applyPropertyAttribution({
      existing: map,
      slug: "yacht-b",
      entry: {
        source: "earner_affiliate_link",
        earnerUserId: "earner-c",
        channel: "youtube",
      },
      cookieDurationDays: 30,
      now: t0 + 2000,
    });

    expect(map.items["villa-a"]?.earnerUserId).toBe("earner-b");
    expect(map.items["villa-a"]?.channel).toBe("instagram");
    expect(map.items["yacht-b"]?.earnerUserId).toBe("earner-c");
    expect(map.items["unreferred-c"]).toBeUndefined();

    // Preserved via HMAC round-trip cookie serialization
    process.env.PAYLOAD_SECRET = process.env.PAYLOAD_SECRET || "test-secret-key-for-vitest";
    const token = serializeAffiliateCookie(map);
    const decoded = parseAffiliateCookie(token);
    expect(decoded.v).toBe(1);
    expect(typeof token).toBe("string");
  });

  it("normalizes referral channels from explicit src param or referer host", () => {
    expect(normalizeChannel("WhatsApp")).toBe("whatsapp");
    expect(normalizeChannel(null, "https://www.instagram.com/p/abc")).toBe("instagram");
    expect(normalizeChannel(null, null)).toBe("direct");
  });

  it("resolves Earner commission percentage strictly by Service Type", () => {
    const base = {
      recipientRole: "EARNER" as const,
      isActive: true,
      description: null,
      updatedByEmail: null,
      updatedAt: new Date().toISOString(),
    };
    const rules: CommissionRule[] = [
      {
        ...base,
        id: "r1",
        ruleKind: "earner_affiliate",
        serviceType: "stay",
        commissionPercent: 8,
      },
      {
        ...base,
        id: "r2",
        ruleKind: "earner_affiliate",
        serviceType: "experience",
        commissionPercent: 10,
      },
    ];

    const stayRule = resolveServiceCommissionRule(rules, "earner_affiliate", "stay");
    expect(stayRule?.id).toBe("r1");
    expect(computePercentCommission(10000, stayRule!.commissionPercent)).toBe(800);

    const expRule = resolveServiceCommissionRule(rules, "earner_affiliate", "experience");
    expect(expRule?.id).toBe("r2");
    expect(computePercentCommission(10000, expRule!.commissionPercent)).toBe(1000);
  });

  it("calculates manual payout deductions and optional GST metadata", () => {
    const breakdown = calculateManualPayoutBreakdown({
      grossAmount: 10000,
      otherDeductions: 100,
      gstApplicable: true,
      gstPercent: 18,
    });
    expect(breakdown.netPayableAmount).toBe(9900);
    expect(breakdown.gstAmount).toBe(1800);
  });
});

import { describe, expect, it } from "vitest";
import { buildBookingInvoicePdf } from "@/lib/pdf-invoice";

describe("PDF Booking Invoice Generator", () => {
  const baseParams = {
    referenceCode: "TRP-GOA-2026",
    createdAt: new Date("2026-12-23T10:00:00Z"),
    status: "Confirmed",
    paymentStatus: "paid",
    paymentProvider: "razorpay",
    customerName: "Aarav Naik",
    customerEmail: "aarav@example.com",
    customerPhone: "+91 9822000000",
    items: [
      {
        id: "1",
        kind: "stay" as const,
        itemId: "stay-1",
        slug: "casa-solis",
        title: "Casa Solis Assagao Villa",
        subtitle: "2 nights · 2 guests",
        image: "/images/luxury-villa-goa.jpg",
        unitPrice: 10000,
        quantity: 1,
      },
    ],
    subtotal: 10000,
    serviceFee: 500,
    transaction: {
      id: "tx-1",
      provider: "razorpay",
      mode: "TEST",
      providerOrderId: "order_123",
      providerPaymentId: "pay_456",
      amountPaise: 1050000,
      currency: "INR",
      status: "captured",
      updatedAt: new Date().toISOString(),
    },
  };

  it("renders a single-page PDF with Paid status and hides GST when taxAmount is 0", async () => {
    const pdf = await buildBookingInvoicePdf({
      ...baseParams,
      taxAmount: 0,
      total: 10500,
    });
    const text = Buffer.from(pdf).toString("latin1");
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("/Count 1");
    expect(text).toContain("BOOKING INVOICE");
    expect(text).toContain("Payment Status: Paid");
    expect(text).not.toContain("Paid / Completed");
    expect(text).not.toContain("GST \\(18%");
    expect(text).toContain("TERMS & CONDITIONS");
    expect(text).toContain(
      "Thank you for choosing Tripistry. This is a computer-generated invoice"
    );
  });

  it("renders GST line when taxAmount > 0", async () => {
    const pdf = await buildBookingInvoicePdf({
      ...baseParams,
      taxAmount: 1800,
      total: 12300,
    });
    const text = Buffer.from(pdf).toString("latin1");
    expect(text).toContain("GST \\(18% on service price\\)");
  });
});

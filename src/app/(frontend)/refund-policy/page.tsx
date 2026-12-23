import type { Metadata } from "next";
import { getPageBySlug, getSiteSettings } from "@/lib/cms";
import { hasLexicalContent, LexicalRichText } from "@/components/cms/LexicalRichText";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description:
    "Cancellation windows, payment refunds, and host settlement adjustment rules on Tripistry Goa.",
};

export default async function RefundPolicyPage() {
  const [settings, cmsPage] = await Promise.all([
    getSiteSettings(),
    getPageBySlug("refund-policy"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container max-w-3xl space-y-6">
        <h1 className="text-[32px] font-bold text-[#171717]">
          {cmsPage?.title || "Refund & Cancellation Policy"}
        </h1>
        <p className="text-[14px] text-[#666666]">
          {settings.company} · Support: {settings.supportEmail} | info@tripistry.in
        </p>

        {hasLexicalContent(cmsPage?.content) ? (
          <LexicalRichText content={cmsPage?.content} />
        ) : (
          <div className="space-y-6 text-[15px] leading-relaxed text-[#444444]">
            <div className="space-y-2">
              <h2 className="text-[20px] font-bold text-[#171717]">
                1. Customer Cancellation &amp; Refund Eligibility
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Villas &amp; Stays:</strong> Cancellation windows vary by
                  property (typically 48 hours to 14 days before check-in as
                  displayed on each listing).
                </li>
                <li>
                  <strong>Marine &amp; Outdoor Experiences:</strong> If a yacht
                  charter, scuba dive, or Dudhsagar trip is cancelled due to Goa
                  coastal or forest weather advisories, guests receive a full
                  reschedule or 100% refund.
                </li>
                <li>
                  <strong>Tripistry Store:</strong> Unopened artisanal, wellness,
                  and resort items may be returned within 7 days of delivery.
                </li>
                <li>
                  <strong>Refund Processing Time:</strong> Approved refunds are
                  initiated through Razorpay directly to the customer&apos;s
                  original payment method (UPI, Card, or Netbanking) and
                  typically reflect within <strong>5–7 business days</strong>.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="text-[20px] font-bold text-[#171717]">
                2. Host Cancellation, Payout &amp; Commission Terms
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Refunded Bookings:</strong> When a booking is cancelled
                  and refunded to the customer, the corresponding net host payout
                  is cancelled or adjusted in the Host Ledger, and no platform
                  commission is retained on a full refund.
                </li>
                <li>
                  <strong>Host-Initiated Cancellations:</strong> Hosts must keep
                  availability blackout dates up to date in their Host Dashboard.
                  Repeated unexcused host cancellations may lead to listing review
                  or account suspension.
                </li>
                <li>
                  <strong>Payout Disputes:</strong> Hosts can review itemized
                  gross amounts, commission rates, and net payouts in{" "}
                  <code>/host-dashboard</code> and raise settlement inquiries with{" "}
                  <span className="font-semibold text-[#056CB9]">
                    {settings.supportEmail}
                  </span>
                  .
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

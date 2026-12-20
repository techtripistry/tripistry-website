import type { Metadata } from "next";
import { getPageBySlug, getSiteSettings } from "@/lib/cms";

export const metadata: Metadata = {
  title: "Refund & Returns Policy",
  description: "Cancellation, rescheduling, and refund guidelines for Tripistry.",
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
          {cmsPage?.title || "Refund & Returns Policy"}
        </h1>
        <p className="text-[14px] text-[#666666]">
          {settings.company} · Support: {settings.supportEmail}
        </p>
        <div className="space-y-4 text-[15px] leading-relaxed text-[#666666]">
          <p>
            <strong>Villas &amp; Stays:</strong> Cancellation windows vary by
            property (typically 48 hours to 14 days prior to check-in as shown
            on each listing).
          </p>
          <p>
            <strong>Marine &amp; Outdoor Experiences:</strong> If a yacht charter,
            scuba dive, or Dudhsagar safari is cancelled due to Goa coastal or
            forest weather restrictions, guests receive a full reschedule or
            refund credit.
          </p>
          <p>
            <strong>Tripistry Store:</strong> Unopened artisanal, fashion, and
            craft items may be returned within 7 days of delivery.
          </p>
        </div>
      </div>
    </section>
  );
}

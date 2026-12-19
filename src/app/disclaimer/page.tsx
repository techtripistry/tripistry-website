import type { Metadata } from "next";
import { CONTACT_INFO } from "@/data/navigation";

export const metadata: Metadata = {
  title: "Disclaimer",
  description: "Platform disclaimer for Tripistry Goa.",
};

export default function DisclaimerPage() {
  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container max-w-3xl space-y-6">
        <h1 className="text-[32px] font-bold text-[#171717]">Disclaimer</h1>
        <p className="text-[14px] text-[#666666]">{CONTACT_INFO.company}</p>
        <div className="space-y-4 text-[15px] leading-relaxed text-[#666666]">
          <p>
            Tripistry curates verified Goa accommodations, local hosts, marine
            operators, and regional store artisans. Seasonal availability,
            monsoon water-sports schedules, and peak festive pricing may vary by
            date.
          </p>
          <p>
            For verified confirmation details or live concierge updates, reach us
            at {CONTACT_INFO.phone} or {CONTACT_INFO.email}.
          </p>
        </div>
      </div>
    </section>
  );
}

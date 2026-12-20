import type { Metadata } from "next";
import { getPageBySlug, getSiteSettings } from "@/lib/cms";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Booking terms and marketplace guidelines for Tripistry Goa.",
};

export default async function TermsPage() {
  const [settings, cmsPage] = await Promise.all([
    getSiteSettings(),
    getPageBySlug("terms"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container max-w-3xl space-y-6">
        <h1 className="text-[32px] font-bold text-[#171717]">
          {cmsPage?.title || "Terms & Conditions"}
        </h1>
        <p className="text-[14px] text-[#666666]">
          {settings.company} · {settings.address}
        </p>
        <div className="space-y-4 text-[15px] leading-relaxed text-[#666666]">
          <p>
            All stays, water sports, yacht charters, sightseeing tours, and
            self-drive vehicle rentals listed on Tripistry are subject to local
            Goa coastal safety advisories, valid government ID verification, and
            listing-specific house or marine guidelines.
          </p>
          <p>
            Self-drive two-wheeler and car renters must present a valid driving
            license at handover. Marine activities and yacht departures depend on
            Captain of Ports and Goa weather clearances.
          </p>
        </div>
      </div>
    </section>
  );
}

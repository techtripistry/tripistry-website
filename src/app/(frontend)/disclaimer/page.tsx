import type { Metadata } from "next";
import { getPageBySlug, getSiteSettings } from "@/lib/cms";
import { hasLexicalContent, LexicalRichText } from "@/components/cms/LexicalRichText";

export const metadata: Metadata = {
  title: "Disclaimer",
  description: "Platform disclaimer for Tripistry Goa.",
};

export default async function DisclaimerPage() {
  const [settings, cmsPage] = await Promise.all([
    getSiteSettings(),
    getPageBySlug("disclaimer"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container max-w-3xl space-y-6">
        <h1 className="text-[32px] font-bold text-[#171717]">
          {cmsPage?.title || "Disclaimer"}
        </h1>
        <p className="text-[14px] text-[#666666]">{settings.company}</p>
        {hasLexicalContent(cmsPage?.content) ? (
          <LexicalRichText content={cmsPage?.content} />
        ) : (
          <div className="space-y-4 text-[15px] leading-relaxed text-[#666666]">
            <p>
              Tripistry curates verified Goa accommodations, local hosts, marine
              operators, and regional store artisans. Seasonal availability,
              monsoon water-sports schedules, and peak festive pricing may vary
              by date.
            </p>
            <p>
              For verified confirmation details or live concierge updates, reach
              us at {settings.phone} or {settings.email}.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { getPageBySlug, getPublishedExperiences } from "@/lib/cms";
import { ExperiencesCatalog } from "@/components/listings/ListingCatalogs";
import { Skeleton } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Goa Experiences, Water Sports, Dining & Hidden Gems",
  description:
    "Book Grand Island scuba diving, Dudhsagar 4x4 safaris, Vagator sundowner dining, Fontainhas heritage walks, and 4-day Goa tour packages.",
};

export default async function ExperiencesPage() {
  const [experiences, page] = await Promise.all([
    getPublishedExperiences(),
    getPageBySlug("experiences"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <div className="max-w-2xl mb-8">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
            {page?.heroEyebrow || "Services & Experiences"}
          </span>
          <h1 className="mt-1.5 text-[32px] sm:text-[40px] font-bold tracking-tight text-[#171717]">
            {page?.title || "Goa Adventures, Nightlife, Tours & Hidden Gems"}
          </h1>
          <p className="mt-2.5 text-[15px] text-[#666666] leading-relaxed">
            {page?.heroSubtitle ||
              "Curated by Goa locals—from reef scuba dives and waterfall safaris to cliffside tasting tables and Panjim Latin Quarter walks."}
          </p>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <Skeleton className="h-[340px]" />
              <Skeleton className="h-[340px]" />
              <Skeleton className="h-[340px]" />
            </div>
          }
        >
          <ExperiencesCatalog items={experiences} />
        </Suspense>
      </div>
    </section>
  );
}

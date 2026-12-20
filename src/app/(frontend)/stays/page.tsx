import { Suspense } from "react";
import type { Metadata } from "next";
import { getPageBySlug, getPublishedStays } from "@/lib/cms";
import { StaysCatalog } from "@/components/listings/ListingCatalogs";
import { Skeleton } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Luxury Villas, Boutique Hotels & Goa Stays",
  description:
    "Explore private-pool villas in Assagao, cliffside estates in Vagator, Portuguese heritage homes in Anjuna, and beachfront cottages in Palolem.",
};

export default async function StaysPage() {
  const [stays, page] = await Promise.all([
    getPublishedStays(),
    getPageBySlug("stays"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <div className="max-w-2xl mb-8">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
            {page?.heroEyebrow || "Handpicked Goa Stays"}
          </span>
          <h1 className="mt-1.5 text-[32px] sm:text-[40px] font-bold tracking-tight text-[#171717]">
            {page?.title || "Luxury Villas, Heritage Homes & Coastal Retreats"}
          </h1>
          <p className="mt-2.5 text-[15px] text-[#666666] leading-relaxed">
            {page?.heroSubtitle ||
              "Every property is vetted in person by our Anjuna team for pool maintenance, backup power, Wi-Fi speed, and warm local care."}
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
          <StaysCatalog items={stays} />
        </Suspense>
      </div>
    </section>
  );
}

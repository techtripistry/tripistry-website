import { Suspense } from "react";
import type { Metadata } from "next";
import { getPageBySlug, getPublishedProducts } from "@/lib/cms";
import { StoreCatalog } from "@/components/listings/ListingCatalogs";
import { Skeleton } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Tripistry Store — Goan Artisanal Goods, Spices & Wellness",
  description:
    "Shop Fontainhas Azulejos ceramics, Ponda roasted cashews, Assagao botanical oils, and handloom resort linen crafted in Goa.",
};

export default async function StorePage() {
  const [products, page] = await Promise.all([
    getPublishedProducts(),
    getPageBySlug("store"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <div className="max-w-2xl mb-8">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
            {page?.heroEyebrow || "Tripistry Store"}
          </span>
          <h1 className="mt-1.5 text-[32px] sm:text-[40px] font-bold tracking-tight text-[#171717]">
            {page?.title || "Goan Artisanal Craft, Wellness & Gourmet Keepsakes"}
          </h1>
          <p className="mt-2.5 text-[15px] text-[#666666] leading-relaxed">
            {page?.heroSubtitle ||
              "Curated small-batch products from Ponda spice estates, Fontainhas ceramic studios, and Aldona weavers—delivered to your villa or home."}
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
          <StoreCatalog items={products} />
        </Suspense>
      </div>
    </section>
  );
}

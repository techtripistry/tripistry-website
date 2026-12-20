import { Suspense } from "react";
import type { Metadata } from "next";
import { getPageBySlug, getPublishedPosts } from "@/lib/cms";
import { BlogCatalog } from "@/components/blog/BlogCatalog";
import { Skeleton } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Goa Travel Journal & Local Guides",
  description:
    "Read Tripistry's Goa itineraries, yacht charter guides, water sports tips, and neighborhood breakdowns.",
};

export default async function BlogPage() {
  const [posts, page] = await Promise.all([
    getPublishedPosts(),
    getPageBySlug("blog"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <div className="max-w-2xl mb-8">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
            {page?.heroEyebrow || "Tripistry Journal"}
          </span>
          <h1 className="mt-1.5 text-[32px] sm:text-[40px] font-bold tracking-tight text-[#171717]">
            {page?.title || "Goa Travel Guides, Itineraries & Yacht Stories"}
          </h1>
          <p className="mt-2.5 text-[15px] text-[#666666] leading-relaxed">
            {page?.heroSubtitle ||
              "Insider tips across Activities, Itineraries, Yachts, and Stays—written by our Anjuna & Panjim community."}
          </p>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <Skeleton className="h-[320px]" />
              <Skeleton className="h-[320px]" />
              <Skeleton className="h-[320px]" />
              <Skeleton className="h-[320px]" />
            </div>
          }
        >
          <BlogCatalog posts={posts} />
        </Suspense>
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check, MapPin, Shield, Star, Users } from "lucide-react";
import { getPublishedRentals, getRentalBySlug } from "@/lib/cms";
import { Badge } from "@/components/ui/Badge";
import { RentalBookingWidget } from "@/components/listings/BookingWidgets";
import { ListingMediaGallery } from "@/components/listings/ListingMediaGallery";
import { EarnerShareBar } from "@/components/listings/EarnerShareBar";
import { ListingReviewsSection } from "@/components/listings/ListingReviewsSection";
import { getListingReviews } from "@/lib/reviews";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const rentals = await getPublishedRentals();
  return rentals.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const rental = await getRentalBySlug(slug);
  if (!rental) return { title: "Rental Not Found" };
  return {
    title: rental.title,
    description: rental.description,
  };
}

export default async function RentalDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const rental = await getRentalBySlug(slug);
  if (!rental) notFound();

  const reviewData = await getListingReviews(rental.slug);
  const displayRating =
    reviewData.reviewCount > 0 ? reviewData.averageRating : rental.rating;
  const displayReviewCount =
    reviewData.reviewCount > 0 ? reviewData.reviewCount : rental.reviewCount;

  return (
    <section className="py-10 md:py-14">
      <div className="tripistry-container">
        <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-[#666666]">
          <Link href="/" className="hover:text-[#056CB9]">
            Home
          </Link>
          <span>/</span>
          <Link href="/rentals" className="hover:text-[#056CB9]">
            Vehicles &amp; Yachts
          </Link>
          <span>/</span>
          <span className="text-[#171717] font-medium">{rental.title}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{rental.category}</Badge>
          {rental.badge && <Badge tone="sand">{rental.badge}</Badge>}
        </div>

        <h1 className="mt-3 text-[28px] sm:text-[38px] font-bold tracking-tight text-[#171717]">
          {rental.title}
        </h1>

        <div className="mt-2 flex flex-wrap items-center gap-4 text-[14px] text-[#666666]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#056CB9]" />
            {rental.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4 text-[#056CB9]" />
            {rental.capacity}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#171717]">
            <Star className="h-4 w-4 fill-[#056CB9] text-[#056CB9]" />
            {displayRating > 0 && displayReviewCount > 0
              ? `${displayRating.toFixed(2)} (${displayReviewCount})`
              : "No rating"}
          </span>
        </div>

        <ListingMediaGallery
          media={[rental.image, ...(rental.gallery || [])].map((url) => ({
            url,
            title: rental.fileTitles?.[url],
          }))}
          title={rental.title}
        />

        <EarnerShareBar
          listingType="rental"
          listingSlug={rental.slug}
          listingTitle={rental.title}
        />

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-8">
            <div>
              <h2 className="text-[22px] font-semibold text-[#171717]">
                Specifications &amp; Overview
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#666666]">
                {rental.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {rental.specs.map((spec) => (
                  <Badge key={spec} tone="blue">
                    {spec}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-[22px] font-semibold text-[#171717]">
                What&apos;s Included
              </h2>
              <ul className="mt-4 space-y-2.5">
                {rental.inclusions.map((inc) => (
                  <li
                    key={inc}
                    className="flex items-start gap-2.5 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] px-4 py-3 text-[14px] text-[#171717]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#23865A]" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-start gap-3 rounded-[14px] border border-[#056CB9]/15 bg-[#EAF4FB] p-5 text-[14px] text-[#171717]">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#056CB9]" />
              <div>
                <p className="font-semibold">Verified Goa Permit &amp; Safety</p>
                <p className="mt-1 text-[#666666]">
                  All Tripistry rental vehicles carry commercial yellow-board
                  permits, valid coastal insurance, and 24/7 Goa roadside support.
                </p>
              </div>
            </div>

            <ListingReviewsSection
              reviews={reviewData.reviews}
              averageRating={reviewData.averageRating}
              reviewCount={reviewData.reviewCount}
            />
          </div>

          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <RentalBookingWidget rental={rental} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
